import Config

# A variable that's set but blank counts as unset. Docker Compose passes ""
# for anything left empty in .env, and an empty SMTP_HOST used to switch SMTP
# on with no server, so no sign-in email could ever be sent.
env = fn name ->
  case System.get_env(name) do
    nil -> nil
    value -> if String.trim(value) == "", do: nil, else: value
  end
end

if mode = System.get_env("AUTO_MODERATION_MODE") do
  config :inkwell, :auto_moderation_mode, String.to_atom(mode)
end

config :inkwell, :first_entry_nudge_enabled, System.get_env("FIRST_ENTRY_NUDGE_ENABLED") == "true"

# Weekly reading email: "on" (everyone), "admins" (admins only), unset = off.
config :inkwell, :reading_digest, System.get_env("READING_DIGEST")

if config_env() == :prod do
  config :inkwell, :env, :prod

  database_url =
    System.get_env("DATABASE_URL") ||
      raise """
      environment variable DATABASE_URL is missing.
      For example: ecto://USER:PASS@HOST/DATABASE
      """

  # Fly.io Postgres uses sslmode=disable internally
  config :inkwell, Inkwell.Repo,
    url: database_url,
    pool_size: String.to_integer(System.get_env("POOL_SIZE") || "5"),
    ssl: false,
    socket_options: if(System.get_env("FLY_APP_NAME"), do: [:inet6], else: []),
    # Tolerate slow checkouts during Fly Postgres cold starts (auto-suspend wake-up).
    # Default queue_target=50ms drops requests after ~3s; we allow up to 10s.
    queue_target: 5_000,
    queue_interval: 30_000

  secret_key_base =
    System.get_env("SECRET_KEY_BASE") ||
      raise """
      environment variable SECRET_KEY_BASE is missing.
      You can generate one by calling: mix phx.gen.secret
      """

  # Self-hosted mode (unlocks all Plus features, turns billing off). Such a
  # server runs on one address, SITE_URL (FRONTEND_URL also works), and every
  # other host setting defaults to it. inkwell.social keeps its own defaults.
  self_hosted = env.("INKWELL_SELF_HOSTED") == "true"

  site_url =
    (env.("SITE_URL") || env.("FRONTEND_URL") ||
       if(self_hosted,
         do: raise("SITE_URL is missing. Set it to this server's address, e.g. https://journal.example.org"),
         else: "https://inkwell.social"
       ))
    |> String.trim_trailing("/")

  site_host = URI.parse(site_url).host

  host = env.("PHX_HOST") || if(self_hosted, do: site_host, else: "inkwell-api.fly.dev")
  port = String.to_integer(System.get_env("PORT") || "4000")

  config :inkwell, InkwellWeb.Endpoint,
    url: [host: host, port: 443, scheme: "https"],
    http: [
      ip: {0, 0, 0, 0, 0, 0, 0, 0},
      port: port
    ],
    secret_key_base: secret_key_base,
    server: true

  # CORS — allow the frontend domain
  frontend_url = site_url
  config :inkwell, :frontend_url, frontend_url
  config :inkwell, :cors_origins, [frontend_url]

  # API URL (used for absolute image URLs in newsletter emails). A self-hosted
  # server serves images through the site itself.
  config :inkwell, :api_url, env.("API_URL") || if(self_hosted, do: site_url, else: "https://api.inkwell.social")

  config :inkwell, :self_hosted, self_hosted

  # Is this machine on Fly.io? Only there can Fly's client-IP header be trusted.
  config :inkwell, :on_fly, System.get_env("FLY_APP_NAME") != nil

  # This instance's name (defaults to its domain when self-hosted, else "Inkwell")
  config :inkwell, :instance_name, env.("INSTANCE_NAME") || if(self_hosted, do: site_host, else: nil)

  split_list = fn value ->
    (value || "")
    |> String.split(",")
    |> Enum.map(&String.trim/1)
    |> Enum.reject(&(&1 == ""))
  end

  # Admins: by username (ADMIN_USERNAMES) and/or by sign-in address
  # (ADMIN_EMAILS; the magic link proves the address).
  config :inkwell, :admin_usernames, split_list.(env.("ADMIN_USERNAMES"))
  admin_emails = split_list.(env.("ADMIN_EMAILS"))
  config :inkwell, :admin_emails, admin_emails

  # Where member feedback, support requests and appeals go. A self-hosted
  # server must name its own; it used to default to inkwell.social's inbox.
  # (The self-hosted compose file defaults it to ADMIN_EMAIL, which may list
  # several addresses; the first is the contact.)
  contact_email =
    case split_list.(env.("CONTACT_EMAIL") || env.("FEEDBACK_EMAIL")) do
      [first | _] -> first
      [] ->
        cond do
          not self_hosted -> "hello@inkwell.social"
          admin_emails != [] -> hd(admin_emails)
          true -> raise("CONTACT_EMAIL is missing. Set it (or ADMIN_EMAILS) to an address you read.")
        end
    end

  config :inkwell, :feedback_email, contact_email

  # Email via Resend
  config :inkwell, :resend_api_key, env.("RESEND_API_KEY")

  config :inkwell,
         :from_email,
         env.("FROM_EMAIL") ||
           if(self_hosted,
             do: "#{env.("INSTANCE_NAME") || site_host} <noreply@#{site_host}>",
             else: "Inkwell <onboarding@resend.dev>"
           )

  # Email via SMTP (takes priority over Resend when SMTP_HOST is set)
  smtp_host = env.("SMTP_HOST")

  if smtp_host do
    config :inkwell, :smtp,
      host: smtp_host,
      port: String.to_integer(env.("SMTP_PORT") || "587"),
      username: env.("SMTP_USERNAME"),
      password: env.("SMTP_PASSWORD"),
      ssl: env.("SMTP_SSL") == "true",
      auth: env.("SMTP_AUTH") != "false"
  end

  # Search (optional — disabled if MEILI_URL not set)
  config :inkwell, Inkwell.Search,
    url: env.("MEILI_URL"),
    api_key: env.("MEILI_API_KEY")

  # Stripe billing (disabled — account closed, kept for reference)
  config :inkwell, :stripe,
    secret_key: System.get_env("STRIPE_SECRET_KEY"),
    webhook_secret: System.get_env("STRIPE_WEBHOOK_SECRET"),
    price_id: System.get_env("STRIPE_PRICE_ID"),
    ink_donor_price_1: System.get_env("STRIPE_INK_DONOR_PRICE_1"),
    ink_donor_price_2: System.get_env("STRIPE_INK_DONOR_PRICE_2"),
    ink_donor_price_3: System.get_env("STRIPE_INK_DONOR_PRICE_3"),
    success_url: "#{frontend_url}/settings/billing?success=true",
    cancel_url: "#{frontend_url}/settings/billing?canceled=true"

  # Square billing (bridge processor — replaces Stripe)
  config :inkwell, :square,
    access_token: System.get_env("SQUARE_ACCESS_TOKEN"),
    application_id: System.get_env("SQUARE_APPLICATION_ID"),
    location_id: System.get_env("SQUARE_LOCATION_ID"),
    webhook_signature_key: System.get_env("SQUARE_WEBHOOK_SIGNATURE_KEY"),
    plus_plan_variation_id: System.get_env("SQUARE_PLUS_PLAN_VARIATION_ID"),
    plus_annual_plan_variation_id: System.get_env("SQUARE_PLUS_ANNUAL_PLAN_VARIATION_ID"),
    plus_supporter_plan_variation_id: System.get_env("SQUARE_PLUS_SUPPORTER_PLAN_VARIATION_ID"),
    plus_supporter_annual_plan_variation_id:
      System.get_env("SQUARE_PLUS_SUPPORTER_ANNUAL_PLAN_VARIATION_ID"),
    plus_payment_link_override: System.get_env("SQUARE_PLUS_PAYMENT_LINK_OVERRIDE"),
    donor_plan_variation_1: System.get_env("SQUARE_DONOR_PLAN_VARIATION_1"),
    donor_plan_variation_2: System.get_env("SQUARE_DONOR_PLAN_VARIATION_2"),
    donor_plan_variation_3: System.get_env("SQUARE_DONOR_PLAN_VARIATION_3")

  # Slack notifications (optional — disabled if not set)
  # Object storage for uploaded images (Inkwell.ObjectStore). Optional: with
  # no bucket, images stay in Postgres as before (self-hosted default).
  # `fly storage create` sets these five on inkwell-api.
  config :inkwell, :object_store,
    bucket: env.("BUCKET_NAME"),
    endpoint: env.("AWS_ENDPOINT_URL_S3"),
    region: env.("AWS_REGION") || "auto",
    access_key_id: env.("AWS_ACCESS_KEY_ID"),
    secret_access_key: env.("AWS_SECRET_ACCESS_KEY")

  config :inkwell, :slack_webhook_url, env.("SLACK_WEBHOOK_URL")

  # Monitoring (API key for /health/deep endpoint)
  config :inkwell, :monitor_api_key, System.get_env("MONITOR_API_KEY")

  # Healthchecks.io heartbeat ping URLs (one per Oban cron worker)
  # Workers ping these URLs after successful runs. If a ping is missed,
  # Healthchecks.io alerts via Slack. URLs look like: https://hc-ping.com/<uuid>
  healthchecks =
    %{
      cleanup_expired_tokens: System.get_env("HC_CLEANUP_TOKENS"),
      cleanup_orphaned_images: System.get_env("HC_CLEANUP_IMAGES"),
      cleanup_read_notifications: System.get_env("HC_CLEANUP_NOTIFICATIONS"),
      cleanup_abandoned_drafts: System.get_env("HC_CLEANUP_DRAFTS"),
      cleanup_remote_entries: System.get_env("HC_CLEANUP_REMOTE"),
      cleanup_expired_exports: System.get_env("HC_CLEANUP_EXPORTS"),
      cleanup_expired_imports: System.get_env("HC_CLEANUP_IMPORTS"),
      cleanup_unconfirmed_subscribers: System.get_env("HC_CLEANUP_SUBSCRIBERS"),
      newsletter_schedule: System.get_env("HC_NEWSLETTER_SCHEDULE")
    }
    |> Enum.reject(fn {_k, v} -> is_nil(v) or v == "" end)
    |> Map.new()

  config :inkwell, :healthchecks, healthchecks

  # Grafana Cloud metrics (optional — disabled if GRAFANA_METRICS_URL not set)
  # Pusher sends BEAM/DB/Oban/HTTP metrics every 60s via InfluxDB line protocol.
  # Get these values from Grafana Cloud → your stack → Prometheus details.
  grafana_url = System.get_env("GRAFANA_METRICS_URL")

  if is_binary(grafana_url) and grafana_url != "" do
    config :inkwell, :grafana, %{
      metrics_url: grafana_url,
      metrics_user: System.get_env("GRAFANA_METRICS_USER") || "",
      api_key: System.get_env("GRAFANA_API_KEY") || ""
    }
  end

  # Federation / ActivityPub
  config :inkwell, :federation,
    instance_host: env.("INSTANCE_HOST") || if(self_hosted, do: site_host, else: "inkwell-api.fly.dev"),
    frontend_host: site_url

  # Web Push (VAPID keys for browser push notifications)
  vapid_public = env.("VAPID_PUBLIC_KEY")
  vapid_private = env.("VAPID_PRIVATE_KEY")

  if is_binary(vapid_public) and is_binary(vapid_private) do
    from_email = env.("FROM_EMAIL") || "noreply@#{if self_hosted, do: site_host, else: "inkwell.social"}"
    # Extract just the email address if it's in "Name <email>" format
    vapid_subject =
      case Regex.run(~r/<(.+?)>/, from_email) do
        [_, email] -> "mailto:#{email}"
        _ -> "mailto:#{from_email}"
      end

    config :inkwell, :vapid,
      public_key: vapid_public,
      private_key: vapid_private,
      subject: vapid_subject

    config :web_push_encryption, :vapid_details,
      subject: vapid_subject,
      public_key: vapid_public,
      private_key: vapid_private
  end

  # Inkwell app notifications through Firebase Cloud Messaging: the service
  # account JSON from Firebase → Project settings → Service accounts.
  case env.("FCM_SERVICE_ACCOUNT") do
    json when is_binary(json) ->
      case Jason.decode(json) do
        {:ok, %{"project_id" => project_id, "client_email" => email, "private_key" => key}} ->
          config :inkwell, :fcm, %{project_id: project_id, client_email: email, private_key: key}

        _ ->
          IO.warn("FCM_SERVICE_ACCOUNT isn't a Firebase service account JSON; app notifications are off")
      end

    _ ->
      :ok
  end

  # Inkwell app notifications on iPhones, sent straight to Apple's push
  # service (Inkwell.Push.Apns). An APNs key from the Apple Developer account:
  # its id, the team id, and the .p8 file's contents.
  with key_id when is_binary(key_id) <- env.("APNS_KEY_ID"),
       team_id when is_binary(team_id) <- env.("APNS_TEAM_ID"),
       key when is_binary(key) <- env.("APNS_PRIVATE_KEY") do
    config :inkwell, :apns, %{
      key_id: key_id,
      team_id: team_id,
      private_key: String.replace(key, "\\n", "\n"),
      topic: env.("APNS_TOPIC") || "social.inkwell.app"
    }
  end

  # Plus bought in the iPhone app (Inkwell.Billing.AppStore). Purchases and
  # Apple's notifications are checked against Apple's own certificate, so
  # nothing is needed for those; the App Store Server API key (App Store
  # Connect → Users and Access → Integrations → In-App Purchase) only adds a
  # daily re-check.
  config :inkwell, :app_store, %{
    bundle_id: env.("APP_STORE_BUNDLE_ID") || "social.inkwell.app",
    api:
      (with i when is_binary(i) <- env.("APP_STORE_ISSUER_ID"),
            k when is_binary(k) <- env.("APP_STORE_KEY_ID"),
            p when is_binary(p) <- env.("APP_STORE_PRIVATE_KEY") do
         %{issuer_id: i, key_id: k, private_key: String.replace(p, "\\n", "\n")}
       else
         _ -> nil
       end)
  }

  # Plus bought in the Android app through Google Play Billing
  # (Inkwell.Billing.GooglePlay). The service account must be invited in Play
  # Console with "View financial data" and "Manage orders and subscriptions";
  # FCM's service account works if it's the one invited.
  play_account =
    case Jason.decode(env.("GOOGLE_PLAY_SERVICE_ACCOUNT") || env.("FCM_SERVICE_ACCOUNT") || "") do
      {:ok, %{"client_email" => email, "private_key" => key}} -> %{client_email: email, private_key: key}
      _ -> nil
    end

  config :inkwell, :google_play, %{
    package: env.("GOOGLE_PLAY_PACKAGE") || "social.inkwell.app",
    product_id: env.("GOOGLE_PLAY_PRODUCT_ID") || "inkwell_plus",
    service_account: play_account,
    rtdn_token: env.("GOOGLE_PLAY_RTDN_TOKEN")
  }

  # Gazette hashtag ingestion (optional, disabled by default).
  # Kill switch: flip GAZETTE_INGESTION_ENABLED to "true" to activate the
  # hourly cron that polls Mastodon public hashtag timelines for news-topic
  # content. Flip back to anything else (or unset) to disable — takes effect
  # at the next cron tick (<=1h) with no deploy.
  config :inkwell, :gazette_ingestion_enabled,
    System.get_env("GAZETTE_INGESTION_ENABLED") == "true"

  # Optional override for which instances to poll. Comma-separated hostnames.
  # Example: `GAZETTE_SOURCES=mastodon.social,mstdn.social,fosstodon.org`
  gazette_sources_env = System.get_env("GAZETTE_SOURCES")

  if is_binary(gazette_sources_env) and gazette_sources_env != "" do
    list =
      gazette_sources_env
      |> String.split(",", trim: true)
      |> Enum.map(&String.trim/1)
      |> Enum.reject(&(&1 == ""))

    if list != [] do
      config :inkwell, :gazette_sources, list
    end
  end

  # Servers whose trending links make up the Gazette. Comma-separated
  # hostnames; unset uses the defaults in Inkwell.Gazette.Trends.
  case System.get_env("GAZETTE_TREND_SOURCES") do
    value when is_binary(value) and value != "" ->
      config :inkwell,
             :gazette_trend_sources,
             value |> String.split(",", trim: true) |> Enum.map(&String.trim/1) |> Enum.reject(&(&1 == ""))

    _ ->
      :ok
  end

  # Fly.io API token (for custom domain certificate management)
  config :inkwell, :fly_api_token, System.get_env("FLY_API_TOKEN")

  # Hourly low-memory warning for the database machine (DatabaseMemoryWorker).
  # Read-only org token from `fly tokens create readonly`; unset = no check.
  config :inkwell, :db_memory_alert, %{
    token: System.get_env("FLY_METRICS_TOKEN"),
    app: System.get_env("DB_MEMORY_ALERT_APP") || "inkwell-db",
    threshold_mb: String.to_integer(System.get_env("DB_MEMORY_ALERT_MB") || "100"),
    prometheus_url: "https://api.fly.io/prometheus/personal"
  }

  # Post by Email (Postmark inbound webhook)
  # (Inkwell.PostByEmail.domain/0 supplies post.inkwell.social on inkwell.social.)
  config :inkwell, :postmark_inbound_token, env.("POSTMARK_INBOUND_TOKEN")
  config :inkwell, :post_email_domain, env.("POST_EMAIL_DOMAIN")

  # DeepL API (for content translation — free tier: 500K chars/mo)
  config :inkwell, :deepl_api_key, env.("DEEPL_API_KEY")

  # Sign in with Bluesky (Inkwell.Bluesky): ATPROTO_CLIENT_KEY is a private
  # ES256 JWK with a "kid" (Inkwell.Bluesky.Keys.generate_client_key/0).
  # BLUESKY_SIGNIN = "on" for everyone, "admins" while testing, else off.
  config :inkwell, :atproto_client_key, env.("ATPROTO_CLIENT_KEY")
  config :inkwell, :bluesky_signin, env.("BLUESKY_SIGNIN") || "off"
end

# App store review sign-in (Inkwell.Auth.ReviewLogin): one address that signs
# in with a code instead of an emailed link. Off unless both are set (blank
# counts as unset). Outside the prod block so it can be tried locally.
review_env = fn name ->
  case System.get_env(name) do
    v when is_binary(v) and v != "" -> String.trim(v)
    _ -> nil
  end
end

config :inkwell, :review_login, %{
  email: review_env.("APP_REVIEW_EMAIL"),
  code: review_env.("APP_REVIEW_CODE")
}
