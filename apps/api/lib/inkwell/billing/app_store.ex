defmodule Inkwell.Billing.AppStore do
  @moduledoc """
  Plus bought inside the iPhone app through Apple's in-app purchase.

  Apple requires its own payment for digital subscriptions sold in an iPhone
  app, so the app sells Plus through the App Store while the website keeps
  Square (and Android keeps Google Play). Every route ends as the same
  `subscription_tier: "plus"`, and Billing.plus_checkout_state/2 stops a
  member paying twice.

  How a purchase becomes Plus:
    1. The app buys with `appAccountToken` = the member's Inkwell user id (a
       UUID), which Apple signs into every transaction of that subscription.
    2. The page inside the app sends StoreKit's signed transaction (a JWS) to
       `POST /api/billing/app-store` (verify/2), with the session.
    3. We check Apple's signature (the certificate chain in the JWS up to
       Apple Root CA - G3, bundled in priv/apple), the app, the product and
       the account, then set Plus. Nothing to acknowledge: StoreKit finishes
       the transaction in the app once we answer.
    4. Renewals, cancellations, billing problems and refunds arrive as App
       Store Server Notifications V2 (`POST /api/billing/app-store/notifications`),
       signed the same way. With an App Store Server API key configured, a
       daily check (reconcile_all/0) also re-reads every subscription.

  Products in App Store Connect: one subscription group, "Inkwell Plus",
  with four auto-renewable subscriptions (the website's two levels):
  `social.inkwell.plus.member_monthly`, `…member_yearly`,
  `…supporter_monthly`, `…supporter_yearly`. Prices are set in App Store
  Connect and shown in the app from Apple, never hard-coded here.

  Config (`:app_store`, runtime.exs): the bundle id, and optionally the App
  Store Server API key (APP_STORE_ISSUER_ID, APP_STORE_KEY_ID,
  APP_STORE_PRIVATE_KEY) for the daily check. Apple has no way for a server
  to cancel someone's subscription; they do that in their iPhone's Settings.
  """

  import Ecto.Query
  require Logger

  alias Inkwell.Accounts.User
  alias Inkwell.Billing.StorePayments
  alias Inkwell.Repo

  @products %{
    "social.inkwell.plus.member_monthly" => "member-monthly",
    "social.inkwell.plus.member_yearly" => "member-yearly",
    "social.inkwell.plus.supporter_monthly" => "supporter-monthly",
    "social.inkwell.plus.supporter_yearly" => "supporter-yearly"
  }

  # Apple's marker extensions on the certificates that sign App Store data.
  @leaf_oid {1, 2, 840, 113_635, 100, 6, 11, 1}
  @intermediate_oid {1, 2, 840, 113_635, 100, 6, 2, 1}

  @api_production "https://api.storekit.itunes.apple.com"
  @api_sandbox "https://api.storekit-sandbox.itunes.apple.com"

  def products, do: @products

  @doc "The plan (member-yearly…) a product id stands for, or nil."
  def plan_for(product_id), do: Map.get(@products, product_id)

  defp config, do: Application.get_env(:inkwell, :app_store) || %{}
  def bundle_id, do: config()[:bundle_id] || "social.inkwell.app"

  @doc "Where a member manages (or cancels) an App Store subscription."
  def manage_url, do: "https://apps.apple.com/account/subscriptions"

  defp api_key do
    case config()[:api] do
      %{issuer_id: i, key_id: k, private_key: p} = c when is_binary(i) and is_binary(k) and is_binary(p) -> c
      _ -> nil
    end
  end

  @doc "True when the server can ask Apple about subscriptions (the daily check)."
  def api_configured?, do: api_key() != nil

  # --- Checking a purchase from the app ---------------------------------------

  @doc """
  Check a signed transaction the app sent for `user` and apply it.
  Returns {:ok, user} | {:error, :invalid | :wrong_app | :wrong_product | :wrong_account}.
  """
  def verify(%User{} = user, signed) when is_binary(signed) do
    with {:ok, tx} <- decode_signed(signed),
         :ok <- check_app(tx),
         :ok <- check_product(tx),
         :ok <- check_account(tx, user) do
      apply_transaction(user, tx, nil, :purchase)
    end
  end

  def verify(_, _), do: {:error, :invalid}

  defp check_app(%{"bundleId" => b}), do: if(b == bundle_id(), do: :ok, else: {:error, :wrong_app})
  defp check_app(_), do: {:error, :wrong_app}

  defp check_product(%{"productId" => p}), do: if(Map.has_key?(@products, p), do: :ok, else: {:error, :wrong_product})
  defp check_product(_), do: {:error, :wrong_product}

  # The app always buys with the member's id as appAccountToken; Apple can't
  # be talked into signing someone else's.
  defp check_account(tx, %User{id: id}) do
    if is_binary(tx["appAccountToken"]) and String.downcase(tx["appAccountToken"]) == String.downcase(id),
      do: :ok,
      else: {:error, :wrong_account}
  end

  # --- Applying Apple's state ---------------------------------------------------

  @doc false
  def apply_transaction(%User{} = user, tx, renewal, source) do
    now = DateTime.utc_now()
    original_id = tx["originalTransactionId"]
    product = tx["productId"]
    expires = from_ms(tx["expiresDate"])
    grace = renewal && from_ms(renewal["gracePeriodExpiresDate"])
    renews? = not (is_map(renewal) and renewal["autoRenewStatus"] == 0)
    running? = expires != nil and DateTime.compare(expires, now) == :gt
    first_time? = user.app_store_original_transaction_id != original_id and user.subscription_tier != "plus"

    attrs =
      cond do
        # Refunded or taken back by Apple.
        tx["revocationDate"] != nil ->
          %{subscription_tier: "free", subscription_status: "canceled", subscription_expires_at: from_ms(tx["revocationDate"])}

        # Turned off renewing but paid up: Plus until then (EffectiveTier
        # ends it by itself when that time passes).
        running? and not renews? ->
          %{subscription_tier: "plus", subscription_status: "canceled", subscription_expires_at: expires}

        running? ->
          %{subscription_tier: "plus", subscription_status: "active", subscription_expires_at: nil}

        # The renewal payment failed and Apple is retrying in its grace period.
        grace != nil and DateTime.compare(grace, now) == :gt ->
          %{subscription_tier: "plus", subscription_status: "past_due", subscription_expires_at: grace}

        true ->
          %{subscription_tier: "free", subscription_status: "canceled", subscription_expires_at: expires}
      end

    attrs = Map.merge(attrs, %{app_store_original_transaction_id: original_id, app_store_product_id: product})

    cond do
      # A Square or Google Play subscription took over; Apple ending doesn't end Plus.
      attrs.subscription_tier == "free" and other_plus_running?(user) ->
        StorePayments.record_app_store(user, tx)
        clear_subscription(user, original_id)

      true ->
        case user |> User.subscription_changeset(attrs) |> Repo.update() do
          {:ok, updated} ->
            StorePayments.record_app_store(updated, tx)
            after_apply(user, updated, first_time?, source, tx)
            {:ok, updated}

          {:error, %Ecto.Changeset{errors: errors} = cs} ->
            if Keyword.has_key?(errors, :app_store_original_transaction_id),
              do: {:error, :wrong_account},
              else: {:error, cs}
        end
    end
  end

  defp other_plus_running?(%User{} = user) do
    user.subscription_status in ["active", "past_due"] and
      (is_binary(user.square_subscription_id) or is_binary(user.google_play_purchase_token))
  end

  defp clear_subscription(user, original_id) do
    if user.app_store_original_transaction_id == original_id do
      user
      |> User.subscription_changeset(%{app_store_original_transaction_id: nil, app_store_product_id: nil})
      |> Repo.update()
    else
      {:ok, user}
    end
  end

  defp after_apply(old, updated, first_time?, _source, tx) do
    if first_time? and updated.subscription_tier == "plus" do
      sandbox = if tx["environment"] == "Sandbox", do: " (sandbox, no money)", else: ""
      Inkwell.Slack.notify("✦ Plus through the App Store: @#{updated.username} (#{plan_for(updated.app_store_product_id)})#{sandbox}")

      if tx["environment"] != "Sandbox",
        do: Inkwell.Billing.ThankYou.queue(updated, "plus", updated.app_store_original_transaction_id)

      if other_plus_running?(old) do
        Inkwell.Slack.notify(
          "⚠️ @#{updated.username} now has Plus through the App Store and another way too. One of them should be refunded."
        )
      end
    end

    if old.subscription_tier == "plus" and updated.subscription_tier == "free" do
      Logger.info("AppStore: Plus ended for user #{updated.id}")
    end
  end

  # --- Notifications from Apple (App Store Server Notifications V2) -----------

  @doc """
  One App Store Server Notification. Whatever its type (renewed, auto-renew
  off, billing problem, expired, refunded, plan changed), the signed
  transaction and renewal info inside say where the subscription stands, so
  each is handled the same way. Returns :ok, :ignored or {:error, reason}.
  """
  def handle_notification(%{"signedPayload" => signed}) when is_binary(signed) do
    with {:ok, payload} <- decode_signed(signed) do
      data = payload["data"] || %{}

      cond do
        payload["notificationType"] == "TEST" -> :ok
        data["bundleId"] != bundle_id() -> :ignored
        not is_binary(data["signedTransactionInfo"]) -> :ignored
        true -> apply_signed(data["signedTransactionInfo"], data["signedRenewalInfo"])
      end
    end
  end

  def handle_notification(_), do: :ignored

  defp apply_signed(signed_tx, signed_renewal) do
    with {:ok, tx} <- decode_signed(signed_tx),
         :ok <- check_app(tx),
         :ok <- check_product(tx) do
      renewal =
        case is_binary(signed_renewal) && decode_signed(signed_renewal) do
          {:ok, r} -> r
          _ -> nil
        end

      case owner(tx) do
        %User{} = user -> with {:ok, _} <- apply_transaction(user, tx, renewal, :notification), do: :ok
        nil -> {:error, :no_owner}
      end
    else
      {:error, :wrong_product} -> :ignored
      other -> other
    end
  end

  defp owner(tx) do
    original = tx["originalTransactionId"]
    account = tx["appAccountToken"]

    (is_binary(original) && Repo.get_by(User, app_store_original_transaction_id: original)) ||
      (valid_uuid?(account) && Repo.get(User, account)) ||
      nil
  end

  defp valid_uuid?(id) when is_binary(id), do: match?({:ok, _}, Ecto.UUID.cast(id))
  defp valid_uuid?(_), do: false

  # --- The daily check (App Store Server API) ---------------------------------

  @doc "Daily: ask Apple about every member's App Store subscription (a notification may have been missed)."
  def reconcile_all do
    if api_configured?() do
      from(u in User, where: not is_nil(u.app_store_original_transaction_id), select: u.app_store_original_transaction_id)
      |> Repo.all()
      |> Enum.each(fn original_id ->
        refresh(original_id)
        Process.sleep(200)
      end)
    end

    :ok
  end

  @doc "Re-read one subscription from Apple and apply it."
  def refresh(original_id) when is_binary(original_id) do
    with {:ok, body} <- fetch_statuses(original_id),
         {signed_tx, signed_renewal} when is_binary(signed_tx) <- latest(body) do
      apply_signed(signed_tx, signed_renewal)
    else
      nil -> :ignored
      other -> other
    end
  end

  # Of the subscription's transactions, the one ending last.
  defp latest(%{"data" => groups}) when is_list(groups) do
    groups
    |> Enum.flat_map(&(&1["lastTransactions"] || []))
    |> Enum.map(fn t -> {t["signedTransactionInfo"], t["signedRenewalInfo"]} end)
    |> Enum.filter(fn {tx, _} -> is_binary(tx) end)
    |> Enum.max_by(
      fn {tx, _} ->
        case decode_signed(tx) do
          {:ok, %{"expiresDate" => e}} when is_integer(e) -> e
          _ -> 0
        end
      end,
      fn -> nil end
    )
  end

  defp latest(_), do: nil

  defp fetch_statuses(original_id) do
    with %{} = key <- api_key() || {:error, :not_configured},
         {:ok, jwt} <- api_token(key) do
      path = "/inApps/v1/subscriptions/" <> URI.encode(original_id)

      case api_get(@api_production <> path, jwt) do
        {:ok, %{status: 200, body: body}} -> {:ok, decode_body(body)}
        # Subscriptions bought in the sandbox (TestFlight, App Review) live there.
        {:ok, %{status: 404}} -> sandbox_statuses(path, jwt)
        other -> api_error(other)
      end
    end
  end

  defp sandbox_statuses(path, jwt) do
    case api_get(@api_sandbox <> path, jwt) do
      {:ok, %{status: 200, body: body}} -> {:ok, decode_body(body)}
      other -> api_error(other)
    end
  end

  defp api_error({:ok, %{status: 404}}), do: {:error, :not_found}

  defp api_error(other) do
    Logger.warning("AppStore: server API #{inspect(other, limit: 5)}")
    {:error, :retry}
  end

  defp decode_body(%{} = body), do: body
  defp decode_body(body) when is_binary(body), do: Jason.decode!(body)

  @doc false
  def api_token(key, now \\ System.system_time(:second)) do
    jwk = JOSE.JWK.from_pem(key.private_key)

    claims = %{"iss" => key.issuer_id, "iat" => now, "exp" => now + 1800, "aud" => "appstoreconnect-v1", "bid" => bundle_id()}
    {_, jwt} = JOSE.JWT.sign(jwk, %{"alg" => "ES256", "kid" => key.key_id, "typ" => "JWT"}, claims) |> JOSE.JWS.compact()
    {:ok, jwt}
  rescue
    e ->
      Logger.error("AppStore: can't sign with APP_STORE_PRIVATE_KEY: #{Exception.message(e)}")
      {:error, :bad_key}
  end

  defp api_get(url, jwt) do
    req_opts = Application.get_env(:inkwell, :app_store_req_options, [])
    Req.request([method: :get, url: url, auth: {:bearer, jwt}, receive_timeout: 15_000, retry: false] ++ req_opts)
  end

  # --- Apple's signatures -------------------------------------------------------

  @doc """
  Check and decode a JWS signed by the App Store (a transaction, renewal
  info or a notification). The header's x5c chain must lead to a trusted
  Apple root and carry Apple's marker extensions; the leaf's key must have
  signed it. Returns {:ok, payload} or {:error, :invalid}.
  """
  def decode_signed(jws) when is_binary(jws) do
    with [h, p, _s] <- String.split(jws, "."),
         {:ok, %{"alg" => "ES256", "x5c" => [leaf_b64, inter_b64 | _]}} <- b64_json(h),
         {:ok, leaf} <- Base.decode64(leaf_b64),
         {:ok, inter} <- Base.decode64(inter_b64),
         :ok <- check_chain(leaf, inter),
         {:ok, jwk} <- leaf_key(leaf),
         {true, _, _} <- JOSE.JWS.verify_strict(jwk, ["ES256"], jws),
         {:ok, payload} <- b64_json(p) do
      {:ok, payload}
    else
      _ -> {:error, :invalid}
    end
  rescue
    _ -> {:error, :invalid}
  end

  def decode_signed(_), do: {:error, :invalid}

  defp b64_json(part) do
    with {:ok, bin} <- Base.url_decode64(part, padding: false), do: Jason.decode(bin)
  end

  defp check_chain(leaf, inter) do
    chained? =
      Enum.any?(roots(), fn root ->
        match?({:ok, _}, :public_key.pkix_path_validation(root, [inter, leaf], []))
      end)

    if chained? and has_extension?(leaf, @leaf_oid) and has_extension?(inter, @intermediate_oid),
      do: :ok,
      else: {:error, :invalid}
  end

  defp has_extension?(der, oid) do
    cert = :public_key.pkix_decode_cert(der, :otp)
    exts = elem(elem(cert, 1), 10)
    is_list(exts) and Enum.any?(exts, fn ext -> elem(ext, 1) == oid end)
  end

  defp leaf_key(der) do
    cert = :public_key.pkix_decode_cert(der, :otp)
    spki = elem(elem(cert, 1), 7)

    case spki do
      {:OTPSubjectPublicKeyInfo, {:PublicKeyAlgorithm, _, params}, {:ECPoint, _} = point} ->
        {:ok, JOSE.JWK.from_key({point, params})}

      _ ->
        {:error, :invalid}
    end
  end

  # Apple Root CA - G3 (SHA-256 63:34:3A:BF…:3E:91:79), from
  # apple.com/certificateauthority. Tests swap in their own.
  defp roots do
    case Application.get_env(:inkwell, :app_store_roots) do
      [_ | _] = ders ->
        ders

      _ ->
        case :persistent_term.get({__MODULE__, :roots}, nil) do
          nil ->
            ders = [File.read!(Application.app_dir(:inkwell, "priv/apple/AppleRootCA-G3.cer"))]
            :persistent_term.put({__MODULE__, :roots}, ders)
            ders

          ders ->
            ders
        end
    end
  end

  defp from_ms(ms) when is_integer(ms), do: ms |> DateTime.from_unix!(:millisecond) |> DateTime.truncate(:microsecond)
  defp from_ms(_), do: nil
end
