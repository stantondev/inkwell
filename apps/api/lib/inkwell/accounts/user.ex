defmodule Inkwell.Accounts.User do
  use Ecto.Schema
  import Ecto.Changeset

  @primary_key {:id, :binary_id, autogenerate: true}
  @foreign_key_type :binary_id

  schema "users" do
    field :username, :string
    field :email, :string
    field :display_name, :string
    field :bio, :string
    field :bio_html, :string
    field :pronouns, :string
    field :avatar_url, :string
    field :avatar_config, :map
    # How the stamps they've received are arranged (Inkwell.Stamps.Album).
    field :stamp_album, :map
    field :profile_html, :string
    field :profile_css, :string
    field :profile_music, :string
    field :profile_background_url, :string
    field :profile_background_color, :string
    field :profile_accent_color, :string
    field :profile_foreground_color, :string
    field :profile_font, :string
    field :profile_layout, :string
    field :profile_widgets, :map, default: %{}
    # The arrangement of the profile page (Inkwell.ProfileHome).
    field :profile_home, :map
    field :profile_banner_url, :string
    field :profile_status, :string
    field :profile_theme, :string
    field :profile_entry_display, :string, default: "cards"
    field :avatar_frame, :string
    field :avatar_animation, :string
    field :profile_effect, :string
    field :profile_effect_intensity, :string, default: "subtle"
    field :ap_id, :string
    field :public_key, :string
    field :private_key, :string
    field :settings, :map, default: %{}

    # Admin
    field :role, :string, default: "user"
    field :blocked_at, :utc_datetime_usec
    field :strike_count, :integer, default: 0

    # Subscription / billing
    field :stripe_customer_id, :string
    field :stripe_subscription_id, :string
    field :subscription_tier, :string, default: "free"
    field :subscription_status, :string, default: "none"
    field :subscription_expires_at, :utc_datetime_usec

    # Terms acceptance
    field :terms_accepted_at, :utc_datetime_usec

    # Newsletter
    field :newsletter_enabled, :boolean, default: false
    field :newsletter_name, :string
    field :newsletter_description, :string
    field :newsletter_reply_to, :string
    # How newsletter posts go out: "each" (as published), "weekly" or "count"
    # (gathered into a digest; Inkwell.Newsletter.Digests)
    field :newsletter_mode, :string, default: "each"
    field :newsletter_digest_day, :integer, default: 4
    field :newsletter_digest_hour, :integer, default: 14
    field :newsletter_digest_timezone, :string, default: "Etc/UTC"
    field :newsletter_digest_count, :integer, default: 3

    # Writer support
    field :support_url, :string
    field :support_label, :string

    # Stripe Connect (tipping)
    field :stripe_connect_account_id, :string
    field :stripe_connect_enabled, :boolean, default: false
    field :stripe_connect_onboarded, :boolean, default: false

    # Ink Donor (voluntary donation)
    field :ink_donor_stripe_subscription_id, :string
    field :ink_donor_status, :string
    field :ink_donor_amount_cents, :integer

    # Square billing (bridge processor)
    field :square_customer_id, :string
    field :square_subscription_id, :string
    field :google_play_purchase_token, :string
    field :google_play_base_plan, :string
    field :app_store_original_transaction_id, :string
    field :app_store_product_id, :string
    field :square_donor_subscription_id, :string

    # Founding Members (one-time purchase, Plus for as long as Inkwell runs)
    field :founding_member_number, :integer
    field :founding_member_at, :utc_datetime_usec
    field :founding_member_payment_id, :string
    field :founding_member_paid_cents, :integer

    # Free Plus trial (subscription_status "trialing" while active)
    field :plus_trial_started_at, :utc_datetime_usec
    field :plus_member_since, :utc_datetime_usec

    # Automated moderation: nil or "limited" (kept out of Explore/discovery).
    # moderation_cleared_at is set when an admin undoes an automated action.
    field :moderation_state, :string
    field :moderation_cleared_at, :utc_datetime_usec
    # Signed in with (or linked) an older Bluesky/Mastodon account with real
    # history, so the new-account holds don't apply (Inkwell.Moderation.Vouch).
    # Set only by Vouch, never from params.
    field :vouched_at, :utc_datetime_usec
    field :vouched_via, :string

    # Profile improvements
    field :pinned_entry_ids, {:array, :string}, default: []
    field :social_links, :map, default: %{}

    # Profile view counter
    field :visitor_count, :integer, default: 0

    # Language preference (for content translation)
    field :preferred_language, :string

    # Activity tracking
    field :last_active_at, :utc_datetime_usec

    # Post by Email
    field :post_email_token, :string

    # Invitations
    field :invite_code, :string
    field :invited_by_id, :binary_id

    # Signup attribution (see Inkwell.Growth)
    field :signup_referrer_host, :string
    field :signup_ref, :string
    field :signup_landing_path, :string
    field :signup_app, :string
    field :heard_from, :string
    field :heard_from_detail, :string

    has_many :entries, Inkwell.Journals.Entry
    has_many :user_icons, Inkwell.Accounts.UserIcon
    has_many :notifications, Inkwell.Accounts.Notification

    timestamps(type: :utc_datetime_usec)
  end

  # Usernames that could cause brand confusion or conflict with routes
  @reserved_usernames ~w(
    chart inkwell inkwellsocial inkwell_social admin administrator
    moderator mod support help system root superuser
    api auth login signup register settings notifications
    feed explore search admin inbox outbox users
    newsletter billing noreply postmaster webmaster abuse
    switch transparency founding readers
    comments entries fediverse preview drafts arrange play you
    unsubscribe letter prompts decorate looks
  )

  # Brand-related prefixes — any username starting with these is blocked
  # to prevent impersonation (e.g., "inkwell2603", "inkwellofficial")
  @protected_prefixes ~w(inkwell)

  def registration_changeset(user, attrs) do
    user
    |> cast(attrs, [:username, :email, :display_name])
    |> validate_required([:username, :email])
    |> validate_format(:username, ~r/^[a-zA-Z0-9_]{3,30}$/, message: "must be 3-30 alphanumeric characters or underscores")
    |> validate_not_reserved(:username)
    |> validate_format(:email, ~r/^[^\s]+@[^\s]+$/, message: "must be a valid email")
    |> unique_constraint(:username)
    |> unique_constraint(:email)
    |> generate_ap_id()
    |> generate_keys()
  end

  def username_changeset(user, attrs) do
    user
    |> cast(attrs, [:username])
    |> validate_required([:username])
    |> validate_format(:username, ~r/^[a-zA-Z0-9_]{3,30}$/, message: "must be 3-30 alphanumeric characters or underscores")
    |> validate_not_reserved(:username)
    |> unique_constraint(:username)
    |> generate_ap_id()
  end

  def email_changeset(user, attrs) do
    user
    |> cast(attrs, [:email])
    |> validate_required([:email])
    |> validate_format(:email, ~r/^[^\s]+@[^\s]+$/, message: "must be a valid email")
    |> unique_constraint(:email)
  end

  def reserved_username?(username) do
    downcased = String.downcase(username)

    downcased in @reserved_usernames or
      Enum.any?(@protected_prefixes, &String.starts_with?(downcased, &1))
  end

  defp validate_not_reserved(changeset, field) do
    validate_change(changeset, field, fn _, value ->
      if reserved_username?(value) do
        [{field, "is reserved and cannot be used"}]
      else
        []
      end
    end)
  end

  def subscription_changeset(user, attrs) do
    user
    |> cast(attrs, [
      :stripe_customer_id, :stripe_subscription_id,
      :square_customer_id, :square_subscription_id,
      :google_play_purchase_token, :google_play_base_plan,
      :app_store_original_transaction_id, :app_store_product_id,
      :subscription_tier, :subscription_status, :subscription_expires_at,
      :plus_trial_started_at
    ])
    |> unique_constraint(:google_play_purchase_token)
    |> unique_constraint(:app_store_original_transaction_id)
    |> keep_founding_member_plus()
    |> stamp_plus_member_since()
  end

  # Founding Members paid once for Plus for as long as Inkwell runs. Every
  # subscription write in the app goes through subscription_changeset/2 —
  # cancel handlers, Square reconciliation, grace/trial expiry — so this is
  # the single place that guarantees none of them can downgrade one.
  defp keep_founding_member_plus(changeset) do
    if get_field(changeset, :founding_member_number) do
      changeset
      |> put_change(:subscription_tier, "plus")
      |> put_change(:subscription_status, "active")
      |> put_change(:subscription_expires_at, nil)
    else
      changeset
    end
  end

  def founding_member_changeset(user, attrs) do
    user
    |> cast(attrs, [
      :founding_member_number,
      :founding_member_at,
      :founding_member_payment_id,
      :founding_member_paid_cents
    ])
    |> validate_required([:founding_member_number, :founding_member_at])
    |> unique_constraint(:founding_member_number)
    |> unique_constraint(:founding_member_payment_id)
    |> keep_founding_member_plus()
    |> stamp_plus_member_since()
  end

  # Records the first time an account becomes paid Plus (not a free trial).
  # Plus image storage grows each year from this date (Inkwell.Storage), so it
  # is set once and never cleared — a member who leaves and comes back keeps
  # their years.
  defp stamp_plus_member_since(changeset) do
    paid_plus? =
      get_field(changeset, :subscription_tier) == "plus" and
        get_field(changeset, :subscription_status) in ["active", "past_due"]

    if paid_plus? and is_nil(get_field(changeset, :plus_member_since)) do
      put_change(changeset, :plus_member_since, DateTime.utc_now())
    else
      changeset
    end
  end

  @doc """
  True when the account is marked Plus but its paid or granted time is over:
  canceled (or a manual grant, which is stored as canceled), or past_due with
  its grace period over (`Inkwell.Billing.UnpaidRenewals`), with
  `subscription_expires_at` in the past. Such an account is not Plus —
  `Inkwell.SelfHosted.effective_tier/1` and the `EffectiveTier` plug treat it
  as free even before the row itself is updated. Founding Members never
  expire. Trials are ended separately (status "trialing").
  """
  def plus_time_ran_out?(user, now \\ DateTime.utc_now())

  def plus_time_ran_out?(%__MODULE__{} = user, now) do
    user.subscription_tier == "plus" and is_nil(user.founding_member_number) and
      user.subscription_status in ["canceled", "past_due"] and
      not is_nil(user.subscription_expires_at) and
      DateTime.compare(user.subscription_expires_at, now) == :lt
  end

  def plus_time_ran_out?(_, _), do: false

  def founding_member?(%__MODULE__{founding_member_number: n}), do: not is_nil(n)
  def founding_member?(_), do: false

  def stripe_connect_changeset(user, attrs) do
    user
    |> cast(attrs, [:stripe_connect_account_id, :stripe_connect_enabled, :stripe_connect_onboarded])
  end

  def ink_donor_changeset(user, attrs) do
    user
    |> cast(attrs, [:ink_donor_stripe_subscription_id, :ink_donor_status, :ink_donor_amount_cents, :square_donor_subscription_id])
  end

  @allowed_fonts ~w[default lora courier georgia comic-sans times palatino verdana]
  @allowed_layouts ~w[classic wide minimal magazine]
  @allowed_themes ~w[default manuscript broadsheet midnight-library botanical-press neon-terminal watercolor zine]
  # Legacy theme IDs mapped to new ones for backwards compatibility
  @legacy_theme_map %{
    "cottagecore" => "botanical-press",
    "vaporwave" => "neon-terminal",
    "dark-academia" => "midnight-library",
    "retro-web" => "zine",
    "midnight" => "midnight-library",
    "pastel" => "watercolor",
    "ocean" => "broadsheet"
  }
  @allowed_frames ~w[none classic ink-ring notebook wax-seal gilded constellation botanical neon stamp]
  @allowed_entry_displays ~w[full cards preview]
  @allowed_animations ~w[float glow prismatic shimmer]
  @allowed_effects ~w[ink_drops drifting_pages floating_feathers fireflies falling_rain snowfall rising_embers dust_motes confetti stars]
  @allowed_effect_intensities ~w[subtle moderate vibrant]

  def profile_changeset(user, attrs) do
    user
    |> cast(attrs, [
      :display_name, :bio, :bio_html, :pronouns, :avatar_url, :avatar_config,
      :profile_html, :profile_css, :settings,
      :profile_music, :profile_background_url, :profile_banner_url, :profile_background_color,
      :profile_accent_color, :profile_foreground_color, :profile_font, :profile_layout,
      :profile_widgets, :profile_status, :profile_theme, :profile_entry_display, :avatar_frame,
      :avatar_animation, :profile_effect, :profile_effect_intensity,
      :newsletter_enabled, :newsletter_name, :newsletter_description, :newsletter_reply_to,
      :newsletter_mode, :newsletter_digest_day, :newsletter_digest_hour,
      :newsletter_digest_timezone, :newsletter_digest_count,
      :support_url, :support_label,
      :pinned_entry_ids, :social_links,
      :preferred_language, :heard_from, :heard_from_detail
    ])
    |> Inkwell.HtmlSanitizer.sanitize_change(:bio_html)
    |> Inkwell.HtmlSanitizer.sanitize_change(:profile_html, :profile)
    |> validate_length(:bio, max: 2000)
    |> validate_length(:bio_html, max: 10_000)
    |> validate_length(:display_name, max: 100)
    |> validate_length(:profile_status, max: 280)
    |> validate_length(:profile_music, max: 500)
    |> validate_length(:profile_html, max: 50_000)
    |> validate_length(:profile_css, max: 100_000)
    |> validate_length(:newsletter_name, max: 200)
    |> validate_length(:newsletter_description, max: 500)
    |> validate_inclusion(:newsletter_mode, ~w(each weekly count))
    |> validate_number(:newsletter_digest_day, greater_than_or_equal_to: 1, less_than_or_equal_to: 7)
    |> validate_number(:newsletter_digest_hour, greater_than_or_equal_to: 0, less_than_or_equal_to: 23)
    |> validate_number(:newsletter_digest_count, greater_than_or_equal_to: 3, less_than_or_equal_to: 10)
    |> validate_change(:newsletter_digest_timezone, fn field, tz ->
      if Inkwell.Newsletter.Digests.valid_timezone?(tz), do: [], else: [{field, "is not a known time zone"}]
    end)
    |> validate_length(:support_url, max: 500)
    |> validate_length(:support_label, max: 50)
    |> validate_pinned_entries()
    |> maybe_validate_format(:support_url, ~r/^https:\/\/.+/, message: "must be a valid HTTPS URL")
    |> maybe_validate_format(:profile_background_color, ~r/^#[0-9a-fA-F]{6}$/, message: "must be a valid hex color")
    |> maybe_validate_format(:profile_accent_color, ~r/^#[0-9a-fA-F]{6}$/, message: "must be a valid hex color")
    |> maybe_validate_format(:profile_foreground_color, ~r/^#[0-9a-fA-F]{6}$/, message: "must be a valid hex color")
    |> maybe_validate_inclusion(:profile_font, @allowed_fonts)
    |> maybe_validate_inclusion(:profile_layout, @allowed_layouts)
    |> normalize_theme()
    |> maybe_validate_inclusion(:profile_theme, @allowed_themes)
    |> maybe_validate_inclusion(:avatar_frame, @allowed_frames)
    |> maybe_validate_inclusion(:avatar_animation, @allowed_animations)
    |> maybe_validate_inclusion(:profile_effect, @allowed_effects)
    |> maybe_validate_inclusion(:profile_effect_intensity, @allowed_effect_intensities)
    |> maybe_validate_inclusion(:profile_entry_display, @allowed_entry_displays)
    |> validate_avatar_config()
    |> clean_profile_widgets()
    |> maybe_validate_inclusion(:heard_from, Inkwell.Growth.heard_from_options())
    |> validate_length(:heard_from_detail, max: 200)
  end

  @doc "The page arrangement, already cleaned by Inkwell.ProfileHome.normalize/2."
  def home_changeset(user, home), do: change(user, profile_home: home)

  @doc "Signup attribution, written once when the account is created (Inkwell.Growth)."
  def attribution_changeset(user, attrs) do
    user
    |> cast(attrs, [:signup_referrer_host, :signup_ref, :signup_landing_path, :signup_app])
    |> validate_inclusion(:signup_app, ~w(ios android))
    |> validate_length(:signup_referrer_host, max: 253)
    |> validate_length(:signup_ref, max: 64)
    |> validate_length(:signup_landing_path, max: 200)
  end

  defp validate_avatar_config(changeset) do
    case get_change(changeset, :avatar_config) do
      nil -> changeset
      %{"style" => style, "options" => options} when is_binary(style) and is_map(options) -> changeset
      _ -> add_error(changeset, :avatar_config, "must have style and options keys")
    end
  end

  # The old widget settings: an order and a hidden list. Nothing else is kept
  # (the full-page custom HTML mode was retired on 2026-10-16).
  defp clean_profile_widgets(changeset) do
    case fetch_change(changeset, :profile_widgets) do
      {:ok, %{} = widgets} ->
        clean =
          for key <- ["order", "hidden"], is_list(widgets[key]), into: %{} do
            {key, widgets[key] |> Enum.filter(&is_binary/1) |> Enum.take(30)}
          end

        put_change(changeset, :profile_widgets, clean)

      {:ok, _} ->
        put_change(changeset, :profile_widgets, %{})

      :error ->
        changeset
    end
  end

  # Transparently migrate old theme IDs to new ones on save
  defp normalize_theme(changeset) do
    case get_change(changeset, :profile_theme) do
      nil -> changeset
      theme -> put_change(changeset, :profile_theme, Map.get(@legacy_theme_map, theme, theme))
    end
  end

  # Only validate format/inclusion when the field is actually being changed (not nil)
  defp maybe_validate_format(changeset, field, format, opts) do
    case get_change(changeset, field) do
      nil -> changeset
      "" -> changeset
      _ -> validate_format(changeset, field, format, opts)
    end
  end

  defp validate_pinned_entries(changeset) do
    case get_change(changeset, :pinned_entry_ids) do
      nil -> changeset
      ids when is_list(ids) and length(ids) <= 3 -> changeset
      ids when is_list(ids) -> add_error(changeset, :pinned_entry_ids, "cannot pin more than 3 entries")
      _ -> changeset
    end
  end

  defp maybe_validate_inclusion(changeset, field, values) do
    case get_change(changeset, field) do
      nil -> changeset
      "" -> changeset
      _ -> validate_inclusion(changeset, field, values)
    end
  end

  defp generate_ap_id(changeset) do
    case get_change(changeset, :username) do
      nil -> changeset
      username -> put_change(changeset, :ap_id, "https://#{Inkwell.Instance.instance_host()}/users/#{username}")
    end
  end

  defp generate_keys(changeset) do
    if get_change(changeset, :username) do
      {pub, priv} = generate_rsa_keypair()
      changeset
      |> put_change(:public_key, pub)
      |> put_change(:private_key, priv)
    else
      changeset
    end
  end

  defp generate_rsa_keypair do
    key = :public_key.generate_key({:rsa, 2048, 65537})
    private_pem = :public_key.pem_encode([:public_key.pem_entry_encode(:RSAPrivateKey, key)])
    public_key = {:RSAPublicKey, elem(key, 2), elem(key, 3)}
    public_pem = :public_key.pem_encode([:public_key.pem_entry_encode(:SubjectPublicKeyInfo, public_key)])
    {public_pem, private_pem}
  end
end
