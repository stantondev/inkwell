defmodule InkwellWeb.BillingController do
  use InkwellWeb, :controller

  alias Inkwell.Billing

  require Logger

  # How long after we successfully hand a user a checkout URL before we'll mint
  # another one. This exists only to stop a double-clicked button from creating
  # duplicate Payment Links — it is NOT a penalty box, so it is deliberately
  # short and is only ever recorded on SUCCESS (see record_billing_checkout/1).
  #
  # This used to be 900s (15 min) AND was recorded before the attempt ran, so a
  # single failed checkout locked the user out for a quarter of an hour behind
  # the message "You can only process one purchase at a time" — which reads like
  # a card decline. At least one prospective subscriber gave up because of it.
  @billing_checkout_throttle 60

  # A self-hosted server has no payments: everyone has Plus already, and these
  # would open inkwell.social's checkout or start trials that email people in
  # inkwell.social's voice.
  plug :refuse_when_self_hosted
       when action in [:checkout, :donor_checkout, :donate, :onboarding_checkout, :founding_checkout, :start_trial, :sync, :webhook, :google_play_verify, :google_play_rtdn, :app_store_verify, :app_store_notifications]

  defp refuse_when_self_hosted(conn, _opts) do
    if Inkwell.SelfHosted.enabled?() do
      conn
      |> put_status(:not_found)
      |> json(%{error: "Payments aren't available on this server. Everyone here has every feature."})
      |> halt()
    else
      conn
    end
  end

  # POST /api/billing/checkout — create a checkout session (Square Payment Link)
  # Body: {"interval": "year"} for yearly Plus; anything else is monthly.
  def checkout(conn, params) do
    user = conn.assigns.current_user

    with :ok <- check_billing_rate(user),
         :ok <- check_no_active_plus(user) do
      {result, kind} = plus_checkout_session(user, params, :billing)

      case result do
        {:ok, %{url: url}} ->
          record_billing_checkout(user, kind)
          json(conn, %{url: url})

        {:error, :square_not_configured} ->
          conn
          |> put_status(:service_unavailable)
          |> json(%{error: "Billing is not yet configured. Coming soon!"})

        {:error, :plan_pricing_unsupported} ->
          checkout_unavailable(conn)

        {:error, reason} ->
          Logger.error("Checkout session failed: #{inspect(reason)}")
          conn
          |> put_status(:internal_server_error)
          |> json(%{error: "Unable to start checkout. Please try again."})
      end
    else
      {:error, :rate_limited} ->
        conn
        |> put_status(:too_many_requests)
        |> json(%{error: "We just opened a checkout page for you. If it didn't appear, wait a few seconds and try again — nothing has been charged."})

      {:error, reason} when reason in [:already_subscribed, :payment_failed, :cancel_scheduled, :google_play, :app_store] ->
        plus_checkout_refused(conn, reason)
    end
  end

  # POST /api/billing/cancel — cancel Plus subscription (replaces Stripe portal)
  def cancel(conn, _params) do
    user = conn.assigns.current_user

    cond do
      Billing.google_play_plus?(user) -> plus_checkout_refused(conn, :google_play)
      Billing.app_store_plus?(user) -> plus_checkout_refused(conn, :app_store)
      true -> do_cancel(conn, user)
    end
  end

  defp do_cancel(conn, user) do
    case Billing.cancel_subscription(user) do
      {:ok, _user} ->
        json(conn, %{ok: true})

      :ok ->
        json(conn, %{ok: true})

      {:error, :no_subscription} ->
        conn
        |> put_status(:bad_request)
        |> json(%{error: "No active subscription found."})

      {:error, reason} ->
        Logger.error("Cancel subscription failed: #{inspect(reason)}")
        conn
        |> put_status(:internal_server_error)
        |> json(%{error: "Unable to cancel subscription. Please try again."})
    end
  end

  # POST /api/billing/resume — undo a scheduled Plus cancel (keep the existing
  # subscription instead of starting a new one that would double-charge).
  def resume(conn, _params) do
    user = conn.assigns.current_user

    case Billing.resume_subscription(user) do
      {:ok, _user} ->
        json(conn, %{ok: true})

      {:error, :not_resumable} ->
        conn
        |> put_status(:conflict)
        |> json(%{error: "There's no canceled Plus subscription to keep. If your Plus has ended, you can subscribe again."})

      {:error, :square_not_configured} ->
        conn
        |> put_status(:service_unavailable)
        |> json(%{error: "Billing is not yet configured."})

      {:error, reason} ->
        Logger.error("Resume subscription failed for #{user.id}: #{inspect(reason)}")
        conn
        |> put_status(:bad_gateway)
        |> json(%{error: "Couldn't reach Square to keep your Plus. Nothing was charged — please try again."})
    end
  end

  # POST /api/billing/cancel-donor — cancel Ink Donor subscription
  def cancel_donor(conn, _params) do
    user = conn.assigns.current_user

    case Billing.cancel_donor_subscription(user) do
      {:ok, _user} ->
        json(conn, %{ok: true})

      :ok ->
        json(conn, %{ok: true})

      {:error, reason} ->
        Logger.error("Cancel donor subscription failed: #{inspect(reason)}")
        conn
        |> put_status(:internal_server_error)
        |> json(%{error: "Unable to cancel donation. Please try again."})
    end
  end

  # POST /api/billing/portal — legacy endpoint, redirects to cancel
  # Square has no hosted portal — we use inline cancel UI instead
  def portal(conn, _params) do
    conn
    |> put_status(:gone)
    |> json(%{error: "The billing portal is no longer available. Use the cancel button in Settings instead."})
  end

  # POST /api/billing/donor-checkout — monthly Ink Donor is retired (2026-10-17):
  # nobody ever chose it, and badge-only donations fail almost everywhere. People
  # who already give keep their subscription and can cancel it from billing; a
  # one-time gift (`donate/2`) replaces it.
  def donor_checkout(conn, _params), do: donor_retired(conn)

  defp donor_retired(conn) do
    conn
    |> put_status(:gone)
    |> json(%{error: "Monthly Ink Donor has been retired. You can give once from Settings → Billing instead."})
  end

  # POST /api/billing/donate — create a one-time donation checkout
  # Accepts any amount between $1 and $500 (100-50000 cents)
  def donate(conn, %{"amount_cents" => amount_cents})
      when is_integer(amount_cents) and amount_cents >= 100 and amount_cents <= 50000 do
    user = conn.assigns.current_user

    with :ok <- check_billing_rate(user) do
      case Billing.create_donation_checkout_session(user, amount_cents) do
        {:ok, %{url: url}} ->
          record_billing_checkout(user, "donation")
          json(conn, %{url: url})

        {:error, :square_not_configured} ->
          conn
          |> put_status(:service_unavailable)
          |> json(%{error: "Donations are not yet configured. Coming soon!"})

        {:error, :plan_pricing_unsupported} ->
          checkout_unavailable(conn)

        {:error, reason} ->
          Logger.error("Donation checkout failed: #{inspect(reason)}")
          conn
          |> put_status(:internal_server_error)
          |> json(%{error: "Unable to start checkout. Please try again."})
      end
    else
      {:error, :rate_limited} ->
        conn
        |> put_status(:too_many_requests)
        |> json(%{error: "We just opened a checkout page for you. If it didn't appear, wait a few seconds and try again — nothing has been charged."})
    end
  end

  def donate(conn, _params) do
    conn
    |> put_status(:unprocessable_entity)
    |> json(%{error: "Invalid amount. Donations can be between $1 and $500."})
  end

  # POST /api/billing/onboarding-checkout — create checkout during onboarding
  def onboarding_checkout(conn, %{"type" => "plus"} = params) do
    user = conn.assigns.current_user

    with :ok <- check_billing_rate(user),
         :ok <- check_no_active_plus(user) do
      {result, kind} = plus_checkout_session(user, params, :onboarding)

      case result do
        {:ok, %{url: url}} ->
          record_billing_checkout(user, kind)
          json(conn, %{url: url})

        {:error, :square_not_configured} ->
          conn
          |> put_status(:service_unavailable)
          |> json(%{error: "Billing is not yet configured. Coming soon!"})

        {:error, :plan_pricing_unsupported} ->
          checkout_unavailable(conn)

        {:error, reason} ->
          Logger.error("Onboarding checkout (Plus) failed: #{inspect(reason)}")
          conn
          |> put_status(:internal_server_error)
          |> json(%{error: "Unable to start checkout. Please try again."})
      end
    else
      {:error, :rate_limited} ->
        conn
        |> put_status(:too_many_requests)
        |> json(%{error: "We just opened a checkout page for you. If it didn't appear, wait a few seconds and try again — nothing has been charged."})

      {:error, reason} when reason in [:already_subscribed, :payment_failed, :cancel_scheduled, :google_play, :app_store] ->
        plus_checkout_refused(conn, reason)
    end
  end

  def onboarding_checkout(conn, %{"type" => "donor"}), do: donor_retired(conn)

  def onboarding_checkout(conn, %{"type" => "founding"}) do
    founding_checkout_response(conn, :onboarding)
  end

  def onboarding_checkout(conn, _params) do
    conn
    |> put_status(:unprocessable_entity)
    |> json(%{error: "Invalid checkout parameters."})
  end

  # POST /api/billing/founding-checkout — one-time Founding Member purchase
  def founding_checkout(conn, _params), do: founding_checkout_response(conn, :billing)

  defp founding_checkout_response(conn, return_to) do
    user = conn.assigns.current_user

    # Founding replaces a Square subscription by canceling it, but Inkwell
    # can't cancel a Google Play one: that has to be done in Play first.
    cond do
      Billing.google_play_plus?(user) and user.subscription_status in ["active", "past_due"] ->
        plus_checkout_refused(conn, :google_play)

      Billing.app_store_plus?(user) and user.subscription_status in ["active", "past_due"] ->
        plus_checkout_refused(conn, :app_store)

      true ->
        do_founding_checkout(conn, user, return_to)
    end
  end

  defp do_founding_checkout(conn, user, return_to) do

    with :ok <- check_billing_rate(user) do
      case Inkwell.Billing.Founding.create_checkout_session(user, return_to) do
        {:ok, %{url: url}} ->
          record_billing_checkout(user, "founding")
          json(conn, %{url: url})

        {:error, :already_founding_member} ->
          conn
          |> put_status(:conflict)
          |> json(%{error: "You're already a Founding Member — thank you!"})

        {:error, :founding_sold_out} ->
          conn
          |> put_status(:gone)
          |> json(%{error: "All Founding Memberships have been claimed. Plus is still available monthly or yearly."})

        {:error, :square_not_configured} ->
          conn
          |> put_status(:service_unavailable)
          |> json(%{error: "Billing is not yet configured. Coming soon!"})

        {:error, reason} ->
          Logger.error("Founding checkout failed: #{inspect(reason)}")

          conn
          |> put_status(:internal_server_error)
          |> json(%{error: "Unable to start checkout. Please try again."})
      end
    else
      {:error, :rate_limited} ->
        conn
        |> put_status(:too_many_requests)
        |> json(%{error: "We just opened a checkout page for you. If it didn't appear, wait a few seconds and try again — nothing has been charged."})
    end
  end

  # POST /api/billing/start-trial — free 14-day Plus trial, no card
  def start_trial(conn, _params) do
    user = conn.assigns.current_user

    case Inkwell.Billing.Trials.start(user) do
      {:ok, updated} ->
        json(conn, %{
          ok: true,
          subscription_tier: updated.subscription_tier,
          subscription_status: updated.subscription_status,
          subscription_expires_at: updated.subscription_expires_at
        })

      {:error, :already_plus} ->
        conn |> put_status(:conflict) |> json(%{error: "You already have Plus."})

      {:error, :trial_already_used} ->
        conn
        |> put_status(:conflict)
        |> json(%{error: "You've already used your free trial."})

      {:error, reason} ->
        Logger.error("Start trial failed for #{user.id}: #{inspect(reason)}")

        conn
        |> put_status(:internal_server_error)
        |> json(%{error: "Couldn't start your trial. Please try again."})
    end
  end

  # GET /api/billing/status — return current subscription status
  def status(conn, _params) do
    user = conn.assigns.current_user

    dismissed = get_in(user.settings || %{}, ["resubscribe_dismissed"]) == true

    needs_resubscribe =
      if dismissed do
        false
      else
        had_stripe =
          not is_nil(user.stripe_subscription_id) or
          not is_nil(user.ink_donor_stripe_subscription_id)

        has_square =
          not is_nil(user.square_subscription_id) or
          not is_nil(user.square_donor_subscription_id)

        had_stripe and not has_square
      end

    json(conn, %{
      data: %{
        subscription_tier: Inkwell.SelfHosted.effective_tier(user),
        subscription_status: user.subscription_status || "none",
        subscription_expires_at: user.subscription_expires_at,
        ink_donor_status: user.ink_donor_status,
        ink_donor_amount_cents: user.ink_donor_amount_cents,
        self_hosted: Inkwell.SelfHosted.enabled?(),
        processor: "square",
        needs_resubscribe: needs_resubscribe,
        founding_member_number: user.founding_member_number,
        founding_member_at: user.founding_member_at,
        founding: Inkwell.Billing.Founding.status(),
        trial_eligible: Inkwell.Billing.Trials.eligible?(user),
        trial_days: Inkwell.Billing.Trials.trial_days(),
        plus_annual_available: Inkwell.Square.plus_annual_configured?(),
        plus_annual_cents: Inkwell.Square.plus_annual_cents(),
        plus_supporter_available:
          Inkwell.Square.plus_supporter_configured?(:month) and
            Inkwell.Square.plus_supporter_configured?(:year),
        plus_supporter_cents: Inkwell.Square.plus_supporter_cents(),
        plus_supporter_annual_cents: Inkwell.Square.plus_supporter_annual_cents(),
        # "allowed" | "already_subscribed" | "payment_failed" | "cancel_scheduled" | "google_play"
        plus_checkout: Atom.to_string(Billing.plus_checkout_state(user)),
        # founding | google_play | square | trial | other | nil
        plus_source: Billing.plus_source(user),
        # The Android app buys Plus through Google Play (Inkwell.Billing.GooglePlay).
        google_play: %{
          available: Inkwell.Billing.GooglePlay.configured?(),
          product_id: Inkwell.Billing.GooglePlay.product_id(),
          account_id: user.id,
          base_plan: user.google_play_base_plan,
          manage_url: Inkwell.Billing.GooglePlay.manage_url()
        },
        # The iPhone app buys Plus through the App Store (Inkwell.Billing.AppStore).
        app_store: %{
          account_id: user.id,
          product_id: user.app_store_product_id,
          plan: Inkwell.Billing.AppStore.plan_for(user.app_store_product_id),
          manage_url: Inkwell.Billing.AppStore.manage_url()
        },
        plus_resumable: Billing.plus_resumable?(user),
        # Only for a past_due member: Square's invoice page for the missed
        # renewal (or that it was written off) and when Plus stops (asks
        # Square, so not for everyone).
        plus_unpaid: plus_unpaid(user),
        storage: Inkwell.Storage.summary(user)
      }
    })
  end

  defp plus_unpaid(%{subscription_status: "past_due", founding_member_number: nil} = user) do
    invoice = Inkwell.Billing.UnpaidRenewals.renewal_invoice(user) || %{}

    %{
      pay_url: invoice[:url],
      # The admin canceled the invoice in Square: nothing to pay, and "Start
      # Plus again" (cancel the old subscription, then checkout) is the way back.
      written_off: invoice[:state] == :written_off,
      due_date: invoice[:due_date],
      amount_cents: invoice[:amount_cents],
      plus_until: user.subscription_expires_at,
      # Not plus_time_ran_out?/1: the EffectiveTier plug has already set this
      # user's tier to "free" once the grace period is over.
      ended:
        match?(%DateTime{}, user.subscription_expires_at) and
          DateTime.compare(user.subscription_expires_at, DateTime.utc_now()) == :lt
    }
  end

  defp plus_unpaid(_), do: nil

  # POST /api/billing/sync — reconcile local state from Square
  # Fallback when Square webhooks fail to reach us. Safe to call repeatedly.
  def sync(conn, _params) do
    user = conn.assigns.current_user

    # Founding purchases are one-time payments, not subscriptions, so the
    # subscription sync below can't see them. Check them first; a failure
    # here must not block the subscription sync.
    {user, founding_changes} =
      case Inkwell.Billing.Founding.sync_from_square(user) do
        {:ok, u, changes} -> {u, changes}
        _ -> {user, []}
      end

    case Billing.sync_from_square(user) do
      {:ok, updated_user, changes} ->
        changes = founding_changes ++ changes

        json(conn, %{
          ok: true,
          changes: Enum.map(changes, &Atom.to_string/1),
          subscription_tier: updated_user.subscription_tier,
          subscription_status: updated_user.subscription_status,
          ink_donor_status: updated_user.ink_donor_status
        })

      {:error, reason} ->
        Logger.warning("Sync from Square failed for user #{user.id}: #{inspect(reason)}")
        conn
        |> put_status(:service_unavailable)
        |> json(%{error: "Unable to reach Square right now. Please try again in a moment."})
    end
  end

  # POST /api/billing/webhook — receive Square webhook events
  # Raw body is cached by endpoint plug before JSON parsing
  def webhook(conn, _params) do
    raw_body = conn.assigns[:raw_body] || conn.private[:raw_body]
    signature = Plug.Conn.get_req_header(conn, "x-square-hmacsha256-signature") |> List.first()
    remote_ip = remote_ip_string(conn)
    body_size = if is_binary(raw_body), do: byte_size(raw_body), else: 0

    base_log = %{
      source: "square",
      remote_ip: remote_ip,
      body_size: body_size
    }

    if is_nil(raw_body) do
      Billing.log_delivery(Map.merge(base_log, %{status: "missing_body", signature_valid: false, error: "no request body"}))
      Logger.warning("Square webhook received with no body from #{remote_ip}")
      conn |> put_status(:bad_request) |> json(%{error: "Missing request body"})
    else
      case Billing.verify_webhook_signature(raw_body, signature) do
        :ok ->
          case Jason.decode(raw_body) do
            {:ok, event} ->
              event_type = event["type"] || "unknown"

              Billing.log_delivery(
                Map.merge(base_log, %{
                  status: "received",
                  signature_valid: true,
                  event_type: event_type
                })
              )

              Logger.info("Square webhook received: type=#{event_type} from #{remote_ip}")

              # Process reliably via Oban worker (retries, persistence, dedup)
              Inkwell.Workers.WebhookProcessingWorker.new(%{"event" => event})
              |> Oban.insert()

              json(conn, %{received: true})

            {:error, reason} ->
              Billing.log_delivery(
                Map.merge(base_log, %{
                  status: "parse_failed",
                  signature_valid: true,
                  error: "Invalid JSON: #{inspect(reason)}"
                })
              )

              Logger.warning("Square webhook JSON parse failed from #{remote_ip}: #{inspect(reason)}")
              conn |> put_status(:bad_request) |> json(%{error: "Invalid JSON"})
          end

        {:error, reason} ->
          Billing.log_delivery(
            Map.merge(base_log, %{
              status: "signature_failed",
              signature_valid: false,
              error: "Signature verification failed: #{inspect(reason)}"
            })
          )

          Logger.warning("Square webhook signature verification failed from #{remote_ip}: #{inspect(reason)}")
          conn |> put_status(:bad_request) |> json(%{error: "Invalid signature"})
      end
    end
  end

  defp remote_ip_string(conn) do
    case Plug.Conn.get_req_header(conn, "x-forwarded-for") do
      [value | _] when is_binary(value) ->
        value |> String.split(",") |> List.first() |> String.trim()

      _ ->
        case conn.remote_ip do
          nil -> "unknown"
          ip -> :inet.ntoa(ip) |> to_string()
        end
    end
  end

  # ── Private: Rate Limiting & Duplicate Prevention ──────────────────────

  # Check only — never records. A user whose checkout fails must be able to
  # retry immediately, so the throttle is recorded exclusively on success by
  # record_billing_checkout/1 in each action's {:ok, %{url: url}} branch.
  defp check_billing_rate(user) do
    ensure_billing_rate_table()
    key = {:billing_checkout, user.id}
    now = System.system_time(:second)

    case :ets.lookup(:billing_rate_limit, key) do
      [{^key, last_time}] when now - last_time < @billing_checkout_throttle ->
        {:error, :rate_limited}

      _ ->
        :ok
    end
  end

  # Called only after we've successfully handed the user a checkout URL.
  # Also records the attempt so Inkwell.Billing.Funnel can tell "nobody wants
  # to pay" apart from "nobody can pay".
  # Which Plus checkout to open. Body params:
  #   "interval" => "year" for yearly, anything else is monthly
  #   "level"    => "supporter" for the $10/$100 level, anything else is the
  #                 member level ($5/$50), which goes through exactly the same
  #                 functions as before the Supporter level existed.
  # Returns {result, funnel_kind}.
  defp plus_checkout_session(user, params, return_to) do
    yearly? = params["interval"] == "year"
    supporter? = params["level"] == "supporter"

    cond do
      supporter? ->
        interval = if yearly?, do: :year, else: :month

        {Billing.create_plus_supporter_checkout_session(user, interval, return_to),
         if(yearly?, do: "plus_supporter_annual", else: "plus_supporter")}

      yearly? ->
        {Billing.create_plus_annual_checkout_session(user, return_to), "plus_annual"}

      return_to == :onboarding ->
        {Billing.create_onboarding_checkout_session(user, "plus"), "plus"}

      true ->
        {Billing.create_checkout_session(user), "plus"}
    end
  end

  defp record_billing_checkout(user, kind) do
    ensure_billing_rate_table()
    :ets.insert(:billing_rate_limit, {{:billing_checkout, user.id}, System.system_time(:second)})
    Inkwell.Billing.Funnel.record_attempt(user, kind)
    :ok
  end

  @doc """
  POST /api/billing/google-play {purchase_token} — the Android app bought
  Plus through Google Play; the page inside the app sends the token here
  with the session. Checked with Google before anything changes.
  """
  def google_play_verify(conn, %{"purchase_token" => token}) when is_binary(token) do
    user = conn.assigns.current_user

    case Inkwell.Billing.GooglePlay.verify(user, token) do
      {:ok, updated} ->
        json(conn, %{ok: true, subscription_tier: updated.subscription_tier, subscription_status: updated.subscription_status})

      {:error, :pending} ->
        conn |> put_status(202) |> json(%{ok: false, code: "pending", error: "Google Play is still processing the payment. Plus starts as soon as it goes through."})

      {:error, :wrong_account} ->
        conn |> put_status(403) |> json(%{code: "wrong_account", error: "That purchase belongs to another Inkwell account."})

      {:error, :not_configured} ->
        conn |> put_status(503) |> json(%{code: "not_configured", error: "Purchases through Google Play aren't switched on yet."})

      {:error, :retry} ->
        conn |> put_status(503) |> json(%{code: "retry", error: "Couldn't reach Google Play just now. Your purchase is safe; we'll finish it shortly."})

      {:error, reason} when reason in [:not_found, :wrong_product] ->
        conn |> put_status(422) |> json(%{code: Atom.to_string(reason), error: "Google Play doesn't recognise that purchase."})

      {:error, _} ->
        conn |> put_status(422) |> json(%{code: "invalid", error: "Couldn't apply that purchase."})
    end
  end

  def google_play_verify(conn, _),
    do: conn |> put_status(422) |> json(%{code: "invalid", error: "purchase_token is required"})

  @doc """
  POST /api/billing/google-play/rtdn?token=… — Google Play's Real-time
  developer notifications, pushed by Pub/Sub. Always 204 once the token
  matches (Pub/Sub retries anything else).
  """
  def google_play_rtdn(conn, params) do
    expected = (Application.get_env(:inkwell, :google_play) || %{})[:rtdn_token]

    if is_binary(expected) and is_binary(params["token"]) and Plug.Crypto.secure_compare(params["token"], expected) do
      Inkwell.Workers.GooglePlayWorker.new(%{"notification" => Map.drop(params, ["token"])}) |> Oban.insert()
      send_resp(conn, 204, "")
    else
      send_resp(conn, 403, "")
    end
  end

  @doc """
  POST /api/billing/app-store {signed_transaction} — the iPhone app bought
  Plus through the App Store; the page inside the app sends StoreKit's signed
  transaction here with the session. Apple's signature is checked before
  anything changes.
  """
  def app_store_verify(conn, %{"signed_transaction" => signed}) when is_binary(signed) do
    user = conn.assigns.current_user

    case Inkwell.Billing.AppStore.verify(user, signed) do
      {:ok, updated} ->
        json(conn, %{ok: true, subscription_tier: updated.subscription_tier, subscription_status: updated.subscription_status})

      {:error, :wrong_account} ->
        conn |> put_status(403) |> json(%{code: "wrong_account", error: "That purchase belongs to another Inkwell account."})

      {:error, reason} when reason in [:invalid, :wrong_app, :wrong_product] ->
        conn |> put_status(422) |> json(%{code: Atom.to_string(reason), error: "The App Store didn't sign that purchase for Inkwell."})

      {:error, _} ->
        conn |> put_status(422) |> json(%{code: "invalid", error: "Couldn't apply that purchase."})
    end
  end

  def app_store_verify(conn, _),
    do: conn |> put_status(422) |> json(%{code: "invalid", error: "signed_transaction is required"})

  @doc """
  POST /api/billing/app-store/notifications — App Store Server Notifications
  V2. Each is signed by Apple and checked before use; forged or unknown ones
  change nothing. 200 unless something worth retrying went wrong (Apple
  retries anything else for a few days).
  """
  def app_store_notifications(conn, params) do
    case Inkwell.Billing.AppStore.handle_notification(params) do
      {:error, :retry} -> send_resp(conn, 503, "")
      {:error, %Ecto.Changeset{}} -> send_resp(conn, 500, "")
      _ -> send_resp(conn, 200, "")
    end
  end

  # See Billing.plus_checkout_state/1 for the rules and why.
  defp check_no_active_plus(user) do
    case Billing.plus_checkout_state(user) do
      :allowed -> :ok
      reason -> {:error, reason}
    end
  end

  defp checkout_unavailable(conn) do
    conn
    |> put_status(:service_unavailable)
    |> json(%{
      error:
        "Checkout is temporarily unavailable — this is our problem, not your card, " <>
          "and nothing has been charged. We've been alerted and will email you when it's fixed.",
      code: "checkout_unavailable"
    })
  end

  defp plus_checkout_refused(conn, :google_play) do
    conn
    |> put_status(:conflict)
    |> json(%{
      error: "Your Plus is through Google Play. Change or cancel it in the Play Store's Subscriptions.",
      code: "google_play",
      manage_url: Inkwell.Billing.GooglePlay.manage_url()
    })
  end

  defp plus_checkout_refused(conn, :app_store) do
    conn
    |> put_status(:conflict)
    |> json(%{
      error: "Your Plus is through the App Store. Change or cancel it in your iPhone's Settings → your name → Subscriptions.",
      code: "app_store",
      manage_url: Inkwell.Billing.AppStore.manage_url()
    })
  end

  defp plus_checkout_refused(conn, :already_subscribed) do
    conn
    |> put_status(:conflict)
    |> json(%{error: "You already have an active Plus subscription.", code: "already_subscribed"})
  end

  defp plus_checkout_refused(conn, :payment_failed) do
    conn
    |> put_status(:conflict)
    |> json(%{
      error:
        "Your last Plus payment didn't go through, and that subscription is still open. " <>
          "Go to Settings → Billing and choose \"Cancel and start over\": it closes the failed " <>
          "subscription first, so you're never charged twice.",
      code: "payment_failed"
    })
  end

  defp plus_checkout_refused(conn, :cancel_scheduled) do
    user = conn.assigns.current_user

    until =
      case user.subscription_expires_at do
        %DateTime{} = at -> " until " <> Calendar.strftime(at, "%B %-d, %Y")
        _ -> ""
      end

    conn
    |> put_status(:conflict)
    |> json(%{
      error:
        "You've already paid for Plus#{until}. A new subscription now would charge you again " <>
          "for those days. To stay on Plus, choose \"Keep my Plus\" in Settings → Billing.",
      code: "cancel_scheduled"
    })
  end

  defp ensure_billing_rate_table do
    if :ets.whereis(:billing_rate_limit) == :undefined do
      :ets.new(:billing_rate_limit, [:named_table, :public, :set])
    end
  rescue
    ArgumentError -> :ok
  end
end
