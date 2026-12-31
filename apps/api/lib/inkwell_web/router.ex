defmodule InkwellWeb.Router do
  use InkwellWeb, :router

  pipeline :api do
    plug :accepts, ["json"]
    plug :fetch_session
    plug :put_secure_browser_headers
  end

  pipeline :authenticated do
    plug InkwellWeb.Plugs.RequireAuth
    plug InkwellWeb.Plugs.EffectiveTier
    plug InkwellWeb.Plugs.TrackActivity
  end

  pipeline :admin do
    plug InkwellWeb.Plugs.RequireAdmin
  end

  pipeline :optional_auth do
    plug InkwellWeb.Plugs.OptionalAuth
    plug InkwellWeb.Plugs.EffectiveTier
  end

  pipeline :rate_limited do
    plug InkwellWeb.Plugs.RateLimit, max_requests: 5, window_seconds: 300
  end

  pipeline :usage_rate_limited do
    plug InkwellWeb.Plugs.RateLimit, max_requests: 120, window_seconds: 60, bucket: :usage
  end

  pipeline :api_key_rate_limited do
    plug InkwellWeb.Plugs.ApiKeyRateLimit
  end

  pipeline :tight_rate_limit do
    plug InkwellWeb.Plugs.RateLimit, max_requests: 10, window_seconds: 60
  end

  pipeline :write_scope do
    plug InkwellWeb.Plugs.RequireWriteScope
  end

  # Per-user rate limit for content creation (30 writes/minute)
  pipeline :user_write_limited do
    plug InkwellWeb.Plugs.UserRateLimit, max_requests: 30, window_seconds: 60
  end

  # Rate-limited auth endpoints
  scope "/api", InkwellWeb do
    pipe_through [:api, :rate_limited]

    post "/auth/magic-link", AuthController, :send_magic_link
    post "/auth/review-login", AuthController, :review_login
    post "/auth/fediverse/initiate", FediverseAuthController, :initiate
    post "/auth/bluesky/initiate", BlueskyAuthController, :initiate
  end

  # Support contact form — tight rate limit (3 req / 5 min per IP)
  scope "/api", InkwellWeb do
    pipe_through [:api, :tight_rate_limit]

    post "/support/contact", SupportController, :contact
  end

  # Public API — no auth required
  scope "/api", InkwellWeb do
    pipe_through :api

    # Auth
    get "/auth/verify", AuthController, :verify_magic_link
    get "/auth/verify-email", AuthController, :verify_email_change
    get "/auth/claim-session", AuthController, :claim_session
    delete "/auth/session", AuthController, :sign_out
    post "/auth/fediverse/callback", FediverseAuthController, :callback
    post "/auth/bluesky/callback", BlueskyAuthController, :callback
    get "/auth/bluesky/client-metadata", BlueskyAuthController, :client_metadata

    # Public profiles and entries (index/show moved to optional_auth for privacy)

    # Guestbook (public read)
    get "/users/:username/guestbook", GuestbookController, :index

    # RSS feeds
    get "/explore/feed.xml", FeedController, :explore_feed
    get "/users/:username/feed.xml", FeedController, :user_feed
    get "/tags/:tag/feed.xml", FeedController, :tag_feed

    # Sitemap data (public, for Next.js sitemap generation)
    get "/sitemap-data", SitemapController, :index
    get "/transparency", TransparencyController, :show

    # Images (public serving)
    get "/images/:id", EntryImageController, :show

    # Avatar/banner serving (public, for federation)
    get "/avatars/:username", UserController, :serve_avatar
    get "/userpics/:id", UserIconController, :show
    get "/banners/:username", UserController, :serve_banner
    get "/backgrounds/:username", UserController, :serve_background

    # Username availability check (public)
    get "/username-available", UserController, :username_available

    # Profile view counter (public, fire-and-forget)
    post "/users/:username/view", UserController, :increment_views

    # Invite link info (public)
    get "/invite-link/:code", InvitationController, :show_inviter
    get "/invite-token/:token", InvitationController, :show_invite

    # Custom domain resolution (public, called by Next.js middleware)
    get "/custom-domain/resolve", CustomDomainController, :resolve

    # Stripe webhook (public, verified by signature)
    post "/billing/webhook", BillingController, :webhook
    post "/billing/google-play/rtdn", BillingController, :google_play_rtdn
    post "/billing/app-store/notifications", BillingController, :app_store_notifications

    # Inbound email webhook (Postmark, verified by query param token)
    post "/email/inbound", InboundEmailController, :inbound

    # Newsletter (public fixed routes — must come before :username param routes)
    get "/newsletter/confirm", NewsletterController, :confirm
    get "/newsletter/unsubscribe", NewsletterController, :unsubscribe

    # Push notifications (VAPID public key — no auth needed)
    get "/push/vapid-key", PushController, :vapid_key

    # Email notification unsubscribe (one-click, token-verified)
    get "/email-notifications/unsubscribe", EmailNotificationController, :unsubscribe
    post "/email-notifications/unsubscribe", EmailNotificationController, :unsubscribe
  end

  # Which features get used (Inkwell.Usage). Always 204.
  scope "/api", InkwellWeb do
    pipe_through [:api, :usage_rate_limited, :optional_auth]

    post "/usage", UsageController, :create
  end

  # Public endpoints with optional auth (for personalized data)
  scope "/api", InkwellWeb do
    pipe_through [:api, :optional_auth]

    get "/auth/bluesky/status", BlueskyAuthController, :status

    # Footnotes on an entry. Needs the viewer: it was in the public scope,
    # so footnotes on friends-only, private, circle and custom-list entries
    # never loaded for anyone, the writer included.
    get "/users/:username/entries/:slug/comments", CommentController, :index

    # Search (optional auth, so a signed-in reader's blocks are left out;
    # it sat in the public scope until 2026-11-05 and never saw who asked)
    get "/search", SearchController, :search
    # Fediverse search (optional auth for relationship status)
    get "/search/fediverse", SearchController, :fediverse

    # Gazette — the stories the fediverse is sharing (optional auth for
    # blocks, redactions and saved sections)
    get "/gazette", GazetteController, :index
    get "/gazette/topics", GazetteController, :topics
    get "/gazette/editions", GazetteController, :editions
    get "/gazette/stories/:id", GazetteController, :story
    get "/gazette/stories/:id/conversation", GazetteController, :conversation

    # Trending entries (optional auth for my_ink)
    get "/explore/trending", ExploreController, :trending
    get "/explore/writers", ExploreController, :writers
    get "/explore/tags", ExploreController, :tags
    get "/writing-prompts/:id", ExploreController, :writing_prompt
    post "/entries/:entry_id/read", ReadController, :create

    # Public discovery feed (optional auth for my_stamp)
    get "/explore", ExploreController, :index

    # Entry listing and detail (optional auth for privacy — private/friends_only)
    get "/users/:username/entries", EntryController, :index
    get "/users/:username/entries/:slug", EntryController, :show

    get "/feedback", FeedbackController, :index
    get "/feedback/roadmap", FeedbackController, :roadmap
    get "/feedback/releases", FeedbackController, :releases
    get "/feedback/outline", FeedbackController, :outline
    get "/feedback/:id", FeedbackController, :show

    # Circles (optional auth for browse + detail with is_member)
    get "/circles", CircleController, :index
    get "/circles/:slug", CircleController, :show
    get "/circles/:id/entries", CircleController, :entries
    get "/circles/:id/threads/:entry_id", CircleController, :thread_show

    # Writer plans (public/optional-auth)
    get "/writer-plans/by-writer/:username", WriterSubscriptionController, :get_writer_plan

    # Polls (optional auth for my_vote; /polls/active and /polls/history must precede /polls/:id)
    get "/polls", PollController, :index
    get "/polls/active", PollController, :active_widget
    get "/polls/history", PollController, :history
    get "/polls/:id", PollController, :show
    get "/polls/:id/comments", PollController, :list_comments

    # Remote entry detail (optional auth for engagement data)
    get "/remote-entries/:id", RemoteEntryController, :show

    # Comments by entry ID (optional auth for visibility check)
    get "/entries/:entry_id/comments", CommentController, :index_by_entry

    # Stamps (optional auth: author sees who stamped)
    get "/entries/:entry_id/stamps", StampController, :index
    get "/remote-entries/:id/stamps", RemoteEntryController, :stamps

    # Margin notes (inline marginalia — optional auth to filter blocked users)
    get "/entries/:entry_id/margin-notes", MarginNoteController, :index

    # @mention search (must be before /users/:username to avoid matching as username)
    get "/users/mention-search", UserController, :mention_search

    # User profile (optional auth for relationship status)
    get "/users/:username", UserController, :show

    # The calling card that opens when the pointer rests on a name
    get "/users/:username/card", UserController, :card
    get "/fediverse/card", UserController, :fediverse_card

    # What a member is listening to, for their profile (ListenBrainz)
    get "/users/:username/listening", ListenBrainzController, :profile

    # Series (public)
    get "/users/:username/series", SeriesController, :index
    get "/users/:username/series/:slug", SeriesController, :show
  end

  # Authenticated API (with API key rate limiting and write scope enforcement)
  scope "/api", InkwellWeb do
    pipe_through [:api, :authenticated, :api_key_rate_limited, :write_scope, :user_write_limited]

    # Cross-context sign-in handoff (code-confirmed)
    post "/auth/complete-handoff", AuthController, :complete_handoff

    # API key management (session-only — controller rejects API key auth)
    get "/api-keys", ApiKeyController, :index
    post "/api-keys", ApiKeyController, :create
    delete "/api-keys/:id", ApiKeyController, :revoke

    # Auth session
    get "/auth/me", AuthController, :me

    # Fediverse account linking
    get "/auth/fediverse/accounts", FediverseAuthController, :list_accounts
    delete "/auth/fediverse/accounts/:id", FediverseAuthController, :unlink
    post "/auth/fediverse/link", FediverseAuthController, :initiate_link
    get "/auth/bluesky/account", BlueskyAuthController, :show
    delete "/auth/bluesky/account", BlueskyAuthController, :delete
    post "/auth/bluesky/link", BlueskyAuthController, :link

    # Discovery
    get "/discover/writers", UserController, :suggested

    # Current user
    get "/me", UserController, :me
    patch "/me", UserController, :update
    patch "/me/profile", UserController, :update_profile
    put "/me/home", ProfileHomeController, :update
    put "/me/home/look", ProfileHomeController, :wear
    get "/me/birth-chart", BirthChartController, :show
    put "/me/birth-chart", BirthChartController, :update
    delete "/me/birth-chart", BirthChartController, :delete
    put "/me/birth-chart/page", BirthChartController, :page
    get "/me/birth-chart/writing", BirthChartController, :writing
    get "/me/year-pages", YearPageController, :index
    get "/me/stamps", StampController, :album
    get "/me/stamp-album", StampController, :album_book
    put "/me/stamp-album", StampController, :save_album_book
    get "/me/stickers", UserStickerController, :index
    post "/me/stickers", UserStickerController, :create
    patch "/me/stickers/:id", UserStickerController, :update
    delete "/me/stickers/:id", UserStickerController, :delete
    get "/me/sticker-gifts", StickerGiftController, :index
    delete "/me/sticker-gifts/:id", StickerGiftController, :delete
    post "/users/:username/sticker-gifts", StickerGiftController, :create
    post "/me/avatar", UserController, :upload_avatar
    post "/me/banner", UserController, :upload_banner
    post "/me/background", UserController, :upload_background
    delete "/me", UserController, :delete_account

    # Data export
    post "/me/export", ExportController, :create
    get "/me/export", ExportController, :status
    get "/me/export/download", ExportController, :download

    # Data import
    post "/me/import", ImportController, :create
    get "/me/import", ImportController, :status
    post "/me/import/cancel", ImportController, :cancel

    # Push notification subscriptions
    post "/push/subscribe", PushController, :subscribe
    post "/push/unsubscribe", PushController, :unsubscribe
    post "/push/devices", PushController, :register_device
    delete "/push/devices", PushController, :unregister_device

    # User icons
    get "/me/icons", UserIconController, :index
    post "/me/icons", UserIconController, :create
    patch "/me/icons/:id", UserIconController, :update
    delete "/me/icons/:id", UserIconController, :delete

    # Image uploads
    post "/images", EntryImageController, :create
    get "/me/storage", EntryImageController, :storage
    get "/me/archive", ArchiveController, :show
    patch "/me/archive", ArchiveController, :update
    get "/me/reads", ReadController, :summary
    get "/me/checklist", ChecklistController, :show
    get "/me/bluesky", BlueskyBridgeController, :show
    post "/me/bluesky", BlueskyBridgeController, :enable
    delete "/me/bluesky", BlueskyBridgeController, :disable
    post "/images/batch", EntryImageController, :create_batch

    # Post Manager (own entries with filters + bulk ops)
    get "/me/entries", EntryController, :list_own
    get "/me/entries/ids", EntryController, :list_own_ids
    get "/me/entries/export", EntryController, :export_own
    get "/media/resolve", MediaEmbedController, :resolve
    get "/me/listenbrainz", ListenBrainzController, :now_playing
    post "/me/entries/bulk", EntryController, :bulk_action

    # Entries (CRUD)
    get "/drafts", EntryController, :list_drafts
    get "/entries/:id", EntryController, :show_own
    post "/entries", EntryController, :create
    patch "/entries/:id", EntryController, :update
    delete "/entries/:id", EntryController, :delete
    post "/stickies", StickyController, :create
    patch "/stickies/:id", StickyController, :update
    post "/entries/:id/publish", EntryController, :publish

    # Entry versions (history)
    get "/entries/:entry_id/versions", EntryVersionController, :index
    get "/entries/:entry_id/versions/:id", EntryVersionController, :show
    post "/entries/:entry_id/versions/:id/restore", EntryVersionController, :restore

    # Comments
    post "/entries/:entry_id/comments", CommentController, :create
    patch "/comments/:id", CommentController, :update
    delete "/comments/:id", CommentController, :delete

    # Stamps
    post "/entries/:entry_id/stamp", StampController, :create
    delete "/entries/:entry_id/stamp", StampController, :delete

    # Inks (discovery signal)
    post "/entries/:entry_id/ink", InkController, :toggle

    # Inline marginalia (reader annotations anchored to text ranges)
    post "/entries/:entry_id/margin-notes", MarginNoteController, :create
    patch "/margin-notes/:id", MarginNoteController, :update
    delete "/margin-notes/:id", MarginNoteController, :delete

    # Reprints (simple toggle + quote reposts)
    post "/entries/:entry_id/reprint/toggle", ReprintController, :toggle
    post "/entries/:entry_id/reprint", ReprintController, :create
    get "/entries/:entry_id/quote-preview", ReprintController, :quote_preview

    # Bookmarks (reading list)
    post "/entries/:entry_id/bookmark", BookmarkController, :create
    delete "/entries/:entry_id/bookmark", BookmarkController, :delete
    get "/bookmarks", BookmarkController, :index

    # Reading feed
    get "/feed", FeedController, :reading_feed

    # Relationships
    get "/friends", RelationshipController, :friends
    get "/followers", RelationshipController, :followers
    get "/following", RelationshipController, :following
    get "/pen-pals", RelationshipController, :pen_pals
    get "/readers", RelationshipController, :readers
    get "/reading", RelationshipController, :reading
    get "/pending-requests", RelationshipController, :pending_requests
    post "/relationships/:username/follow", RelationshipController, :follow
    post "/relationships/:username/accept", RelationshipController, :accept
    delete "/relationships/:username/unfollow", RelationshipController, :unfollow
    post "/relationships/:username/block", RelationshipController, :block
    delete "/relationships/:username/block", RelationshipController, :unblock
    delete "/relationships/:username/reject", RelationshipController, :reject
    get "/blocked-users", RelationshipController, :blocked_users

    # Fediverse blocking (remote actors + domains)
    post "/fediverse-blocks/actors", FediverseBlockController, :block_actor
    delete "/fediverse-blocks/actors/:remote_actor_id", FediverseBlockController, :unblock_actor
    get "/fediverse-blocks/actors", FediverseBlockController, :list_blocked_actors
    post "/fediverse-blocks/domains", FediverseBlockController, :block_domain
    delete "/fediverse-blocks/domains/:domain", FediverseBlockController, :unblock_domain
    get "/fediverse-blocks/domains", FediverseBlockController, :list_blocked_domains
    get "/fediverse-followers/bots", FediverseFollowerController, :bots
    post "/fediverse-followers/bots/remove", FediverseFollowerController, :remove_bots
    delete "/fediverse-followers/:remote_actor_id", FediverseFollowerController, :remove

    get "/fediverse-followers", RelationshipController, :fediverse_followers
    get "/fediverse-following", RelationshipController, :fediverse_following
    get "/fediverse-connections", RelationshipController, :fediverse_connections

    # Username
    patch "/me/username", UserController, :update_username
    post "/me/email", UserController, :request_email_change

    # Series (management)
    get "/series", SeriesController, :list_own
    post "/series", SeriesController, :create
    patch "/series/:id", SeriesController, :update
    delete "/series/:id", SeriesController, :delete
    put "/series/:id/entries", SeriesController, :reorder

    # Friend filters
    get "/filters", FriendFilterController, :index
    post "/filters", FriendFilterController, :create
    patch "/filters/:id", FriendFilterController, :update
    delete "/filters/:id", FriendFilterController, :delete

    # Top friends
    get "/me/top-friends", TopFriendController, :index
    put "/me/top-friends", TopFriendController, :update

    # Notifications
    get "/notifications", NotificationController, :index
    post "/notifications/read", NotificationController, :mark_read
    post "/notifications/:id/reply", NotificationController, :reply_target
    delete "/notifications/:id", NotificationController, :delete

    # Feedback / Roadmap
    post "/feedback", FeedbackController, :create
    patch "/feedback/:id", FeedbackController, :update
    post "/feedback/:id/vote", FeedbackController, :vote
    delete "/feedback/:id/vote", FeedbackController, :unvote
    post "/feedback/:id/comments", FeedbackController, :create_comment
    patch "/feedback/comments/:comment_id", FeedbackController, :update_comment
    delete "/feedback/comments/:comment_id", FeedbackController, :delete_comment

    # Billing (authenticated)
    post "/billing/checkout", BillingController, :checkout
    post "/billing/donor-checkout", BillingController, :donor_checkout
    post "/billing/onboarding-checkout", BillingController, :onboarding_checkout
    post "/billing/portal", BillingController, :portal
    post "/billing/cancel", BillingController, :cancel
    post "/billing/resume", BillingController, :resume
    post "/billing/cancel-donor", BillingController, :cancel_donor
    post "/billing/donate", BillingController, :donate
    post "/billing/sync", BillingController, :sync
    post "/billing/founding-checkout", BillingController, :founding_checkout
    post "/billing/start-trial", BillingController, :start_trial
    get "/billing/status", BillingController, :status
    post "/billing/google-play", BillingController, :google_play_verify
    post "/billing/app-store", BillingController, :app_store_verify

    # Remote entry interactions (federated)
    post "/remote-entries/:id/stamp", RemoteEntryController, :stamp
    delete "/remote-entries/:id/stamp", RemoteEntryController, :unstamp
    post "/remote-entries/:id/ink", RemoteEntryController, :toggle_ink
    post "/remote-entries/:id/reprint/toggle", ReprintController, :toggle_remote
    post "/remote-entries/:id/reprint", ReprintController, :create_remote
    get "/remote-entries/:id/quote-preview", ReprintController, :quote_preview_remote
    get "/remote-entries/:id/comments", RemoteEntryController, :list_comments
    post "/remote-entries/:id/comments", RemoteEntryController, :create_comment

    # Fediverse follow (requires auth)
    post "/search/fediverse/follow", SearchController, :fediverse_follow
    post "/fediverse/follow", SearchController, :fediverse_follow_by_ap_id
    delete "/fediverse/unfollow", RelationshipController, :fediverse_unfollow

    # Guestbook (authenticated actions)
    post "/users/:username/guestbook", GuestbookController, :create
    delete "/guestbook/:id", GuestbookController, :delete

    # Letters (private messaging between pen pals)
    get    "/pen-pal-exchange",                         PenPalExchangeController, :show
    post   "/pen-pal-exchange",                         PenPalExchangeController, :create
    delete "/pen-pal-exchange",                         PenPalExchangeController, :delete
    get  "/conversations",                              ConversationController, :index
    get  "/conversations/search",                       ConversationController, :search
    post "/conversations/:id/actions",                  ConversationController, :update_view
    post "/conversations",                              ConversationController, :create
    get  "/conversations/:id",                          ConversationController, :show
    post "/conversations/:id/read",                     ConversationController, :mark_read
    post "/conversations/:id/letters",                  LetterController, :create
    patch "/conversations/:id/letters/:letter_id",      LetterController, :update
    delete "/conversations/:id/letters/:letter_id",     LetterController, :delete

    # Tipping / Stripe Connect (authenticated)
    post "/tipping/connect", TippingController, :connect
    get "/tipping/connect/status", TippingController, :status
    post "/tipping/connect/dashboard", TippingController, :dashboard
    post "/tipping/connect/disconnect", TippingController, :disconnect
    post "/tipping/connect/refresh", TippingController, :refresh

    # Tips (authenticated)
    post "/tips", TippingController, :create_tip
    post "/tips/:id/confirm", TippingController, :confirm_tip
    get "/tips/received", TippingController, :tips_received
    get "/tips/sent", TippingController, :tips_sent
    get "/tips/stats", TippingController, :tip_stats

    # Writer subscription plans (authenticated)
    # Static routes MUST come before parameterized :id routes
    get "/writer-plans/mine", WriterSubscriptionController, :get_my_plan
    get "/writer-plans/subscriptions", WriterSubscriptionController, :my_subscriptions
    get "/writer-plans/subscribers", WriterSubscriptionController, :list_subscribers
    get "/writer-plans/stats", WriterSubscriptionController, :stats
    get "/writer-plans/check/:writer_id", WriterSubscriptionController, :check_subscription
    post "/writer-plans", WriterSubscriptionController, :create_plan
    patch "/writer-plans/:id", WriterSubscriptionController, :update_plan
    delete "/writer-plans/:id", WriterSubscriptionController, :archive_plan
    post "/writer-plans/:id/checkout", WriterSubscriptionController, :create_checkout
    delete "/writer-plans/subscriptions/:writer_id", WriterSubscriptionController, :cancel_subscription

    # Circles (authenticated)
    get "/my-circles", CircleController, :my_circles
    post "/circles", CircleController, :create
    patch "/circles/:id", CircleController, :update
    delete "/circles/:id", CircleController, :delete
    post "/circles/:id/transfer", CircleController, :transfer_ownership
    post "/circles/:id/join", CircleController, :join
    delete "/circles/:id/leave", CircleController, :leave
    get "/circles/:id/members", CircleController, :members
    patch "/circles/:id/members/:user_id", CircleController, :update_member_role
    delete "/circles/:id/members/:user_id", CircleController, :remove_member
    post "/circles/:id/prompt", CircleController, :set_prompt
    delete "/circles/:id/prompt", CircleController, :clear_prompt
    delete "/circles/:id/entries/:entry_id", CircleController, :remove_entry
    get "/circles/:id/discussions", CircleController, :list_discussions
    post "/circles/:id/discussions", CircleController, :create_discussion
    get "/circles/discussions/:discussion_id", CircleController, :show_discussion
    patch "/circles/discussions/:discussion_id", CircleController, :update_discussion
    delete "/circles/discussions/:discussion_id", CircleController, :delete_discussion
    get "/circles/discussions/:discussion_id/responses", CircleController, :list_responses
    post "/circles/discussions/:discussion_id/responses", CircleController, :create_response
    patch "/circles/responses/:response_id", CircleController, :update_response
    delete "/circles/responses/:response_id", CircleController, :delete_response

    # Polls (authenticated)
    get "/my-polls", PollController, :my_polls
    post "/polls/:id/vote", PollController, :vote
    post "/polls/:id/close-own", PollController, :close_own
    delete "/polls/:id/own", PollController, :delete_own
    patch "/polls/:id", PollController, :update_entry_poll
    post "/entries/:entry_id/poll", PollController, :create_entry_poll
    post "/polls/:id/comments", PollController, :create_comment
    delete "/polls/comments/:comment_id", PollController, :delete_comment

    # Translation (authenticated, rate-limited to 20 req / 5 min per user)
    post "/translate", TranslationController, :translate

    # URL embed metadata fetching (authenticated)
    post "/embeds/fetch", EmbedController, :fetch

    # Content reports (authenticated)
    post "/entries/:entry_id/report", ReportController, :create
    post "/users/:username/report", ReportController, :create_account

    # Invitations (authenticated)
    get "/invite-code", InvitationController, :get_code
    get "/invitations", InvitationController, :index
    get "/invitations/stats", InvitationController, :stats
    post "/invitations", InvitationController, :create

    # Post by Email (authenticated, Plus-only)
    post "/me/post-email/enable", UserController, :enable_post_email
    post "/me/post-email/disable", UserController, :disable_post_email
    post "/me/post-email/regenerate", UserController, :regenerate_post_email

    # Custom domains (authenticated)
    get "/custom-domain", CustomDomainController, :show
    post "/custom-domain", CustomDomainController, :create
    post "/custom-domain/check", CustomDomainController, :check
    delete "/custom-domain", CustomDomainController, :delete

    # Newsletter (authenticated endpoints)
    get "/newsletter/settings", NewsletterController, :get_settings
    patch "/newsletter/settings", NewsletterController, :update_settings
    get "/newsletter/subscribers", NewsletterController, :list_subscribers
    delete "/newsletter/subscribers/:id", NewsletterController, :remove_subscriber
    post "/newsletter/import", NewsletterController, :import_subscribers
    post "/newsletter/send", NewsletterController, :send_newsletter
    get "/newsletter/sends", NewsletterController, :list_sends
    delete "/newsletter/sends/:id", NewsletterController, :cancel_send
    get "/newsletter/stats", NewsletterController, :stats
    get "/newsletter/digest", NewsletterController, :digest
    post "/newsletter/digest/send", NewsletterController, :send_digest_now
    delete "/newsletter/digest/entries/:id", NewsletterController, :remove_from_digest
  end

  # Newsletter public parameterized routes — MUST be after the authenticated scope
  # so GET /newsletter/settings (static) matches before GET /newsletter/:username
  scope "/api", InkwellWeb do
    pipe_through :api

    get "/newsletter/:username", NewsletterController, :subscribe_page
    post "/newsletter/:username/subscribe", NewsletterController, :subscribe
  end

  # Admin API (requires auth + admin role)
  scope "/api/admin", InkwellWeb do
    pipe_through [:api, :authenticated, :admin]

    # Signup sources
    get "/growth", GrowthAdminController, :index

    # Which features get used
    get "/usage", UsageController, :report

    # Automated moderation review
    get "/moderation", ModerationAdminController, :index
    get "/moderation/check", ModerationAdminController, :check
    post "/moderation/scan", ModerationAdminController, :scan
    post "/moderation/:id/undo", ModerationAdminController, :undo

    # Founder announcement emails
    get "/announcement", AnnouncementController, :show
    post "/announcement/test", AnnouncementController, :test
    post "/announcement/send", AnnouncementController, :send_all

    # Dashboard stats
    get "/stats", AdminController, :stats

    # Billing / Square webhook health + reconciliation
    get "/billing-overview", AdminController, :billing_overview
    post "/reconcile-subscriptions", AdminController, :reconcile_subscriptions
    post "/sync-user-by-email", AdminController, :sync_user_by_email
    get "/square-subscriptions", AdminController, :square_subscriptions
    get "/square-payments", AdminController, :square_payments
    post "/attach-square-subscription", AdminController, :attach_square_subscription
    post "/grant-plus-until", AdminController, :grant_plus_until
    post "/run-grace-expiration", AdminController, :run_grace_expiration

    # User management
    get "/users", AdminController, :list_users
    get "/users-overview", AdminController, :users_overview
    get "/users-overview/members", AdminController, :users_overview_members
    get "/users/:id", AdminController, :show_user
    patch "/users/:id/role", AdminController, :set_role
    patch "/users/:id/rename", AdminController, :rename_user
    post "/users/:id/block", AdminController, :block_user
    post "/users/:id/unblock", AdminController, :unblock_user
    post "/users/:id/warn", AdminController, :warn_user
    get "/users/:id/warnings", AdminController, :list_user_warnings
    delete "/users/:id", AdminController, :delete_user

    # Entry management
    get "/entries", AdminController, :list_entries
    delete "/entries/:id", AdminController, :delete_entry
    post "/entries/:id/mark-sensitive", AdminController, :mark_sensitive
    post "/entries/:id/unmark-sensitive", AdminController, :unmark_sensitive

    # Polls (admin)
    get "/polls", PollController, :admin_index
    post "/polls", PollController, :create_platform
    post "/polls/:id/close", PollController, :close
    delete "/polls/:id", PollController, :delete

    # Content reports (admin)
    get "/reports", ReportController, :index
    patch "/reports/:id", ReportController, :update

    # Warnings audit log (admin) — platform-wide list
    get "/warnings", AdminController, :list_warnings

    # Relay management (admin)
    get "/relays", RelayController, :index
    post "/relays", RelayController, :create
    post "/relays/:id/pause", RelayController, :pause
    post "/relays/:id/resume", RelayController, :resume
    delete "/relays/:id", RelayController, :delete

    # Domain defederation (admin)
    get "/blocked-domains", AdminController, :list_blocked_domains
    post "/blocked-domains", AdminController, :admin_block_domain
    delete "/blocked-domains/:domain", AdminController, :admin_unblock_domain

    # Search reindex (admin)
    post "/reindex-search", AdminController, :reindex_search

    # Link preview backfill (admin)
    post "/backfill-link-previews", AdminController, :backfill_link_previews

    # Federation diagnostics (admin)
    get "/federation/status", FederationDebugController, :status
    post "/federation/refresh-engagement", FederationDebugController, :refresh_engagement
    post "/federation/test-webfinger", FederationDebugController, :test_webfinger
    post "/federation/test-actor", FederationDebugController, :test_actor
  end

  # Health check — used by Fly.io and external monitors
  scope "/", InkwellWeb do
    pipe_through :api
    get "/health", HealthController, :check
    get "/health/deep", HealthController, :deep
  end

  # ActivityPub / Federation endpoints
  scope "/", InkwellWeb do
    get "/.well-known/webfinger", FederationController, :webfinger
    get "/.well-known/host-meta", FederationController, :host_meta
    get "/.well-known/nodeinfo", FederationController, :nodeinfo
    get "/nodeinfo/2.0", FederationController, :nodeinfo_schema_20
    get "/nodeinfo/2.1", FederationController, :nodeinfo_schema

    # Entry AP object (Article) — by slug (for Mastodon URL search) and by UUID
    get "/entries/by-slug/:username/:slug", FederationController, :entry_object_by_slug
    get "/entries/:id", FederationController, :entry_object

    # Comment AP object (Note) — lets remote servers resolve threads
    get "/comments/:id", FederationController, :comment_object

    # Actor endpoint (content negotiation: AP JSON vs browser redirect)
    get "/users/:username", FederationController, :actor
    get "/users/:username/outbox", FederationController, :outbox
    get "/users/:username/featured", FederationController, :featured
    get "/users/:username/guestbook-post", FederationController, :guestbook_post
    get "/users/:username/guestbook", FederationController, :guestbook_collection
    get "/users/:username/guestbook/:id", FederationController, :guestbook_note
    get "/users/:username/followers", FederationController, :followers
    get "/users/:username/following", FederationController, :following
    post "/users/:username/inbox", FederationController, :inbox
    post "/inbox", FederationController, :shared_inbox
  end
end
