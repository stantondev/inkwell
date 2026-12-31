import Config

config :inkwell,
  ecto_repos: [Inkwell.Repo],
  generators: [timestamp_type: :utc_datetime_usec]

config :inkwell, InkwellWeb.Endpoint,
  url: [host: "localhost"],
  adapter: Bandit.PhoenixAdapter,
  render_errors: [
    formats: [json: InkwellWeb.ErrorJSON],
    layout: false
  ],
  pubsub_server: Inkwell.PubSub,
  live_view: [signing_salt: "inkwell_signing_salt"]

config :logger, :console,
  format: "$time $metadata[$level] $message\n",
  metadata: [:request_id]

config :phoenix, :json_library, Jason

# Automated spam moderation: :dry_run (score + Slack "would block", change
# nothing) or :enforce. Overridden by AUTO_MODERATION_MODE in runtime.exs.
config :inkwell, :auto_moderation_mode, :dry_run

# Monthly running costs shown on the public /transparency page, in cents.
# {label, monthly_cents, note}. Update these when a bill changes.
config :inkwell, :transparency_costs, [
  # Fly: the October 2026 invoice ($59.76, database at 1 GB) plus $5.00 for
  # the database going to 2 GB on 2026-11-25.
  {"Hosting (Fly.io)", 6476, "Website, API, database and search servers"},
  {"Email (Resend)", 2000, "Sign-in links, notifications and newsletters"}
]

# What running Inkwell has cost, for /transparency's "Since Inkwell opened".
# Real bills, one line per calendar month: the Fly invoice plus Resend ($20).
# Add a line when each month's Fly invoice arrives (fly.io → Billing). Any
# month after the last line is estimated from :transparency_costs above, and
# the page says so.
config :inkwell, :transparency_started_on, ~D[2026-02-20]

config :inkwell, :transparency_bills, [
  {~D[2026-02-01], 3878 + 2000},
  {~D[2026-03-01], 2993 + 2000},
  {~D[2026-04-01], 4660 + 2000},
  {~D[2026-05-01], 4747 + 2000},
  {~D[2026-06-01], 4589 + 2000},
  {~D[2026-07-01], 4722 + 2000},
  {~D[2026-08-01], 4719 + 2000},
  {~D[2026-09-01], 4616 + 2000},
  {~D[2026-10-01], 5976 + 2000},
  {~D[2026-11-01], 5952 + 2000}
]

# What the app stores keep of each payment, in percent. Apple takes 30% until
# its Small Business Program approves Inkwell (applied 2026-12-10); change
# app_store to 15 when it does. Each payment keeps the rate it was made at.
config :inkwell, :store_fee_percent, %{"app_store" => 30, "google_play" => 15}

config :inkwell, Oban,
  repo: Inkwell.Repo,
  queues: [
    default: 5,
    federation: 5,
    search_indexing: 3,
    email: 5,
    gazette_ingestion: 2
  ],
  plugins: [
    # Rescue jobs orphaned in the `executing` state — e.g. a worker process that
    # hung on a stalled remote, or died without releasing its slot. Without this,
    # a stuck job holds its queue slot indefinitely; that once wedged the
    # `default` queue and starved the daily cleanup crons until a manual machine
    # restart (site "down", Healthchecks.io alerts). rescue_after is set longer
    # than our longest legitimate job (newsletter batch sends, full search
    # reindex) so a slow-but-healthy job is never double-run.
    {Oban.Plugins.Lifeline, rescue_after: :timer.minutes(60)},
    # Keep the oban_jobs table from growing unbounded — trim completed/discarded
    # jobs older than 2 days (was 7: ~40,000 finished jobs, mostly the
    # every-minute crons, and a 136 MB args index for 20 MB of rows).
    {Oban.Plugins.Pruner, max_age: 60 * 60 * 24 * 2},
    {Oban.Plugins.Cron,
     crontab: [
       # Daily cleanups — kept on their original UTC slots (low-traffic hours,
       # already spread across the morning).
       {"0 3 * * *", Inkwell.Workers.CleanupExpiredTokensWorker},
       {"0 4 * * *", Inkwell.Workers.CleanupOrphanedImagesWorker},
       # Object storage for images (no-ops without a bucket)
       {"*/15 * * * *", Inkwell.Workers.ObjectStoreDeletionWorker},
       {"20 4 * * *", Inkwell.Workers.MoveImagesToObjectStoreWorker},
       {"30 4 * * *", Inkwell.Workers.CleanupReadNotificationsWorker},
       {"0 5 * * *", Inkwell.Workers.CleanupAbandonedDraftsWorker},
       {"15 5 * * *", Inkwell.Workers.CleanupRelayContentWorker},
       {"30 5 * * *", Inkwell.Workers.CleanupRemoteEntriesWorker},
       {"0 6 * * *", Inkwell.Workers.CleanupExpiredExportsWorker},
       {"30 6 * * *", Inkwell.Workers.CleanupExpiredImportsWorker},
       {"0 7 * * *", Inkwell.Workers.CleanupUnconfirmedSubscribersWorker},
       # Automated spam moderation: hourly scan of new/reported/active
       # accounts, a daily sweep, and a daily Slack digest (14:00 UTC).
       {"27 * * * *", Inkwell.Workers.AutoModerationWorker, args: %{"scope" => "recent"}},
       {"45 6 * * *", Inkwell.Workers.AutoModerationWorker, args: %{"scope" => "all"}},
       {"0 14 * * *", Inkwell.Workers.AutoModerationWorker, args: %{"scope" => "digest"}},
       # End free Plus trials whose 14 days are up — hourly at :41.
       {"41 * * * *", Inkwell.Workers.ExpirePlusTrialsWorker},
       # "Your first page" email to signups 3–10 days old who haven't written.
       # Does nothing unless FIRST_ENTRY_NUDGE_ENABLED=true.
       {"0 16 * * *", Inkwell.Workers.FirstEntryNudgeWorker},
       # Weekly reading email (what the people you follow wrote) — Sundays
       # 14:00 UTC. Does nothing unless READING_DIGEST is "on" or "admins".
       {"0 14 * * 0", Inkwell.Workers.ReadingDigestWorker},
       # New Year pages come back to the people who asked, on December 31
       # (and once more on January 1 in case that run was missed).
       {"0 15 31 12 *", Inkwell.Workers.YearPageWorker},
       {"0 15 1 1 *", Inkwell.Workers.YearPageWorker},
       # Checkouts started vs. subscriptions completed — Mondays 15:00 UTC.
       {"0 15 * * 1", Inkwell.Workers.BillingFunnelWorker},
       # Hourly: warn on Slack when the database machine's free memory is low
       {"50 * * * *", Inkwell.Workers.DatabaseMemoryWorker},
       # Unpaid Plus / Ink Donor renewals (Square renews ~17:00 UTC)
       {"10 18 * * *", Inkwell.Workers.UnpaidRenewalsWorker},
       # Plus bought in the Android app: re-read every Google Play subscription.
       {"20 18 * * *", Inkwell.Workers.GooglePlayWorker},
       {"25 18 * * *", Inkwell.Workers.AppStoreWorker},
       {"* * * * *", Inkwell.Workers.PublishScheduledEntriesWorker},
       # Newsletter scheduler — every 5 minutes. Healthchecks.io is configured
       # to expect a ping every 5 minutes; changing this cadence requires
       # updating the Healthchecks check period to match.
       {"*/5 * * * *", Inkwell.Workers.NewsletterScheduleWorker},
       # Newsletter digests (weekly ones go out a couple of minutes past the
       # writer's chosen hour)
       {"2 * * * *", Inkwell.Workers.NewsletterDigestWorker},
       # Verify remote entries — was every 4h at :30, now every 8h. Deletion
       # detection latency goes from ~4h → ~8h; fine at this scale.
       {"30 1-23/8 * * *", Inkwell.Workers.VerifyRemoteEntriesWorker},
       # Fediverse posts' replies/boosts/favourites from followed accounts, by
       # the post's age (Inkwell.Federation.Engagement.ttl_seconds/2).
       {"*/15 * * * *", Inkwell.Workers.RefreshEngagementWorker},
       # Replies, likes and reposts on entries shared to Bluesky
       {"7-59/15 * * * *", Inkwell.Workers.BlueskyEngagementWorker},
       # Custom-domain DNS/cert polling — was every 5m, now every 15m at :03.
       # Means a user adding a domain waits up to 15min for the first check
       # instead of 5min; acceptable since they're already waiting on DNS TTLs.
       {"3-59/15 * * * *", Inkwell.Workers.CustomDomainCheckWorker},
       # Poll close — was every 5m, now every 15m at :11. Polls expire on
       # their own; this just flips the DB status column.
       {"11-59/15 * * * *", Inkwell.Workers.PollCloseWorker},
       # Hashtag polling for Explore's fediverse posts — every 6h at :23.
       # (It used to feed the Gazette too; the Gazette now reads trending links.)
       {"23 */6 * * *", Inkwell.Workers.GazetteIngestionScheduler},
       # Gazette: read the fediverse's trending links hourly, and publish the
       # morning (11:05 UTC) and evening (22:05 UTC) editions.
       {"41 * * * *", Inkwell.Workers.GazetteWorker, args: %{"task" => "ingest"}},
       {"5 11,22 * * *", Inkwell.Workers.GazetteWorker, args: %{"task" => "edition"}}
     ]}
  ]

import_config "#{config_env()}.exs"
