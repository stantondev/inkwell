defmodule Inkwell.Billing.GooglePlay do
  @moduledoc """
  Plus bought inside the Android app through Google Play Billing.

  Google Play requires its own billing for digital subscriptions bought in an
  app, so the app sells Plus through Play while the website keeps Square.
  Either way the result is the same `subscription_tier: "plus"`; the
  website's Plus and the app's Plus never overlap (Billing.plus_checkout_state/2
  and the app both refuse a second subscription).

  How a purchase becomes Plus:
    1. The app starts the purchase with `obfuscatedAccountId` = the member's
       Inkwell user id, so the purchase can't be claimed by anyone else.
    2. The page inside the app sends the purchase token to
       `POST /api/billing/google-play` (verify/2), with the session.
    3. We ask Google (subscriptionsv2) what the subscription is, check the
       product and the account, store the token, set Plus, and acknowledge
       the purchase (Google refunds anything unacknowledged after 3 days).
    4. Renewals, cancellations, grace periods and refunds arrive as Real-time
       developer notifications (Pub/Sub push to `/api/billing/google-play/rtdn`)
       and a daily check (`reconcile_all/0`); both just re-read the
       subscription and apply it.

  Products in Play Console: one subscription, `inkwell_plus`, with base plans
  `member-monthly`, `member-yearly`, `supporter-monthly`, `supporter-yearly`
  (the same two levels as the website). Prices are set in Play Console and
  shown in the app from Google, never hard-coded here.

  Config (`:google_play`, runtime.exs): package name, product id, the service
  account (GOOGLE_PLAY_SERVICE_ACCOUNT, falling back to FCM_SERVICE_ACCOUNT;
  it must be invited in Play Console with financial-data permission) and the
  RTDN token (GOOGLE_PLAY_RTDN_TOKEN). Unset = Play purchases are off.
  """

  import Ecto.Query
  require Logger

  alias Inkwell.Accounts.User
  alias Inkwell.Repo

  @scope "https://www.googleapis.com/auth/androidpublisher"
  @api "https://androidpublisher.googleapis.com/androidpublisher/v3/applications"
  @base_plans ~w(member-monthly member-yearly supporter-monthly supporter-yearly)

  def base_plans, do: @base_plans

  defp config, do: Application.get_env(:inkwell, :google_play) || %{}
  def package, do: config()[:package] || "social.inkwell.app"
  def product_id, do: config()[:product_id] || "inkwell_plus"
  defp account, do: config()[:service_account]

  @doc "True when the server can check Play purchases."
  def configured?, do: match?(%{client_email: _, private_key: _}, account())

  @doc "Where a member manages (or cancels) a Play subscription."
  def manage_url do
    "https://play.google.com/store/account/subscriptions?sku=#{product_id()}&package=#{package()}"
  end

  # --- Checking a purchase from the app ---------------------------------------

  @doc """
  Check a purchase token the app sent for `user` and apply it.
  Returns {:ok, user} | {:error, :pending | :wrong_product | :wrong_account | :not_found | :not_configured | :retry}.
  """
  def verify(%User{} = user, token) when is_binary(token) and byte_size(token) > 10 do
    with true <- configured?() || {:error, :not_configured},
         {:ok, sub} <- fetch(token),
         :ok <- check_product(sub),
         :ok <- check_account(sub, user),
         :ok <- check_not_pending(sub) do
      apply_subscription(user, token, sub, :purchase)
    end
  end

  def verify(_, _), do: {:error, :not_found}

  defp check_product(sub) do
    if Enum.any?(sub["lineItems"] || [], &(&1["productId"] == product_id())),
      do: :ok,
      else: {:error, :wrong_product}
  end

  # The app always sets obfuscatedAccountId to the member's id; a purchase
  # made for another account (or none) can't be claimed with this session.
  defp check_account(sub, %User{id: id}) do
    if get_in(sub, ["externalAccountIdentifiers", "obfuscatedExternalAccountId"]) == id,
      do: :ok,
      else: {:error, :wrong_account}
  end

  defp check_not_pending(%{"subscriptionState" => "SUBSCRIPTION_STATE_PENDING"}), do: {:error, :pending}
  defp check_not_pending(_), do: :ok

  # --- Applying Google's state --------------------------------------------------

  @doc false
  def apply_subscription(%User{} = user, token, sub, source) do
    state = sub["subscriptionState"]
    line = line_item(sub)
    expiry = parse_time(line["expiryTime"])
    base_plan = get_in(line, ["offerDetails", "basePlanId"])
    now = DateTime.utc_now()
    first_time? = user.google_play_purchase_token != token and user.subscription_tier != "plus"

    attrs =
      case state do
        "SUBSCRIPTION_STATE_ACTIVE" ->
          %{subscription_tier: "plus", subscription_status: "active", subscription_expires_at: nil}

        "SUBSCRIPTION_STATE_IN_GRACE_PERIOD" ->
          %{subscription_tier: "plus", subscription_status: "past_due", subscription_expires_at: expiry}

        # Canceled but paid up to expiryTime: Plus until then (EffectiveTier
        # ends it by itself when that time passes).
        "SUBSCRIPTION_STATE_CANCELED" ->
          if expiry && DateTime.compare(expiry, now) == :gt,
            do: %{subscription_tier: "plus", subscription_status: "canceled", subscription_expires_at: expiry},
            else: %{subscription_tier: "free", subscription_status: "canceled", subscription_expires_at: expiry}

        # On hold (payment failed past grace), paused, expired, revoked.
        _ ->
          %{subscription_tier: "free", subscription_status: "canceled", subscription_expires_at: expiry}
      end

    attrs = Map.merge(attrs, %{google_play_purchase_token: token, google_play_base_plan: base_plan})

    cond do
      # A later Square subscription took over; Google ending doesn't end Plus.
      attrs.subscription_tier == "free" and square_plus_active?(user) ->
        clear_token(user, token)

      true ->
        case user |> User.subscription_changeset(attrs) |> Repo.update() do
          {:ok, updated} ->
            maybe_acknowledge(token, sub)
            Inkwell.Billing.StorePayments.record_google_play(updated, sub, line)
            after_apply(user, updated, first_time?, source, state)
            {:ok, updated}

          {:error, %Ecto.Changeset{errors: errors} = cs} ->
            if Keyword.has_key?(errors, :google_play_purchase_token),
              do: {:error, :wrong_account},
              else: {:error, cs}
        end
    end
  end

  defp square_plus_active?(%User{} = user),
    do: is_binary(user.square_subscription_id) and user.subscription_status in ["active", "past_due"]

  defp clear_token(user, token) do
    if user.google_play_purchase_token == token do
      user |> User.subscription_changeset(%{google_play_purchase_token: nil, google_play_base_plan: nil}) |> Repo.update()
    else
      {:ok, user}
    end
  end

  defp after_apply(old, updated, first_time?, _source, state) do
    if first_time? and updated.subscription_tier == "plus" do
      Inkwell.Slack.notify("✦ Plus through Google Play: @#{updated.username} (#{updated.google_play_base_plan})")
      Inkwell.Billing.ThankYou.queue(updated, "plus", updated.google_play_purchase_token)

      if square_plus_active?(old) do
        Inkwell.Slack.notify(
          "⚠️ @#{updated.username} now has Plus through both Square and Google Play. One of them should be refunded."
        )
      end
    end

    if old.subscription_tier == "plus" and updated.subscription_tier == "free" do
      Logger.info("GooglePlay: Plus ended for user #{updated.id} (#{state})")
    end
  end

  # Google refunds a purchase that isn't acknowledged within 3 days.
  defp maybe_acknowledge(token, %{"acknowledgementState" => "ACKNOWLEDGEMENT_STATE_PENDING"} = sub) do
    if sub["subscriptionState"] in ["SUBSCRIPTION_STATE_ACTIVE", "SUBSCRIPTION_STATE_IN_GRACE_PERIOD"] do
      product = (line_item(sub)["productId"] || product_id()) |> URI.encode_www_form()

      case request(:post, "#{@api}/#{package()}/purchases/subscriptions/#{product}/tokens/#{URI.encode_www_form(token)}:acknowledge", json: %{}) do
        {:ok, %{status: s}} when s in 200..299 -> :ok
        other -> Logger.warning("GooglePlay: acknowledge failed: #{inspect(other)}")
      end
    end
  end

  defp maybe_acknowledge(_, _), do: :ok

  @doc """
  Stops a Google Play subscription renewing (account deletion). The member
  keeps nothing on Inkwell afterwards, so this is a cancel, not a refund.
  """
  def cancel(%User{google_play_purchase_token: token, username: username}, product \\ nil)
      when is_binary(token) do
    product = URI.encode_www_form(product || product_id())

    case request(:post, "#{@api}/#{package()}/purchases/subscriptions/#{product}/tokens/#{URI.encode_www_form(token)}:cancel", json: %{}) do
      {:ok, %{status: s}} when s in 200..299 ->
        Logger.info("GooglePlay: canceled the subscription of @#{username}")
        :ok

      other ->
        Logger.error("GooglePlay: FAILED to cancel the subscription of @#{username}: #{inspect(other)}")
        {:error, :cancel_failed}
    end
  end

  def cancel(_, _), do: :ok

  defp line_item(sub) do
    items = sub["lineItems"] || []
    Enum.find(items, List.first(items) || %{}, &(&1["productId"] == product_id()))
  end

  defp parse_time(nil), do: nil

  defp parse_time(s) when is_binary(s) do
    case DateTime.from_iso8601(s) do
      {:ok, dt, _} -> DateTime.truncate(dt, :microsecond)
      _ -> nil
    end
  end

  # --- Notifications from Google (RTDN) ---------------------------------------

  @doc """
  A Pub/Sub push from Play's Real-time developer notifications. Every kind
  of change (renewed, canceled, on hold, refunded, plan switched) is handled
  the same way: read the subscription again and apply it.
  """
  def handle_notification(%{"message" => %{"data" => data}}) when is_binary(data) do
    with {:ok, json} <- Base.decode64(data, ignore: :whitespace),
         {:ok, payload} <- Jason.decode(json) do
      case payload do
        %{"packageName" => pkg} when pkg != nil and pkg != "" ->
          if pkg == package(), do: handle_payload(payload), else: :ignored

        _ ->
          :ignored
      end
    else
      _ -> :ignored
    end
  end

  def handle_notification(_), do: :ignored

  defp handle_payload(%{"subscriptionNotification" => %{"purchaseToken" => token}}), do: refresh(token)
  defp handle_payload(%{"voidedPurchaseNotification" => %{"purchaseToken" => token}}), do: refresh(token)
  defp handle_payload(_), do: :ignored

  @doc "Re-read one subscription from Google and apply it to whoever owns it."
  def refresh(token) when is_binary(token) do
    with true <- configured?() || {:error, :not_configured},
         {:ok, sub} <- fetch(token),
         %User{} = user <- owner(token, sub) || {:error, :no_owner} do
      if sub["subscriptionState"] == "SUBSCRIPTION_STATE_PENDING",
        do: :ok,
        else: (with {:ok, _} <- apply_subscription(user, token, sub, :notification), do: :ok)
    end
  end

  defp owner(token, sub) do
    linked = sub["linkedPurchaseToken"]
    account_id = get_in(sub, ["externalAccountIdentifiers", "obfuscatedExternalAccountId"])

    Repo.get_by(User, google_play_purchase_token: token) ||
      (linked && Repo.get_by(User, google_play_purchase_token: linked)) ||
      (valid_uuid?(account_id) && Repo.get(User, account_id)) ||
      nil
  end

  defp valid_uuid?(id) when is_binary(id), do: match?({:ok, _}, Ecto.UUID.cast(id))
  defp valid_uuid?(_), do: false

  @doc "Daily: re-read every member's Play subscription (in case a notification was missed)."
  def reconcile_all do
    if configured?() do
      from(u in User, where: not is_nil(u.google_play_purchase_token), select: u.google_play_purchase_token)
      |> Repo.all()
      |> Enum.each(fn token ->
        case refresh(token) do
          {:error, :not_found} -> forget_expired(token)
          _ -> :ok
        end

        Process.sleep(200)
      end)
    end

    :ok
  end

  # Google forgets tokens of subscriptions that ended long ago (410).
  defp forget_expired(token) do
    case Repo.get_by(User, google_play_purchase_token: token) do
      %User{subscription_tier: tier} = user when tier != "plus" -> clear_token(user, token)
      _ -> :ok
    end
  end

  # --- Google API ----------------------------------------------------------------

  @doc false
  def fetch(token) do
    url = "#{@api}/#{package()}/purchases/subscriptionsv2/tokens/#{URI.encode_www_form(token)}"

    case request(:get, url, []) do
      {:ok, %{status: 200, body: %{} = body}} -> {:ok, body}
      {:ok, %{status: s}} when s in [400, 404, 410] -> {:error, :not_found}
      {:ok, %{status: 401}} ->
        Inkwell.GoogleServiceAccount.forget(account(), @scope)
        {:error, :retry}

      {:ok, %{status: s, body: body}} ->
        Logger.warning("GooglePlay: #{s} #{inspect(body)}")
        {:error, :retry}

      {:error, reason} ->
        Logger.warning("GooglePlay: #{inspect(reason)}")
        {:error, :retry}
    end
  end

  defp request(method, url, opts) do
    req_opts = Application.get_env(:inkwell, :google_play_req_options, [])

    with {:ok, access} <- Inkwell.GoogleServiceAccount.access_token(account(), @scope, req_opts) do
      Req.request([method: method, url: url, auth: {:bearer, access}, receive_timeout: 15_000, retry: false] ++ req_opts ++ opts)
    end
  end
end
