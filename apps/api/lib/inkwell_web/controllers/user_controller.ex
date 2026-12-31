defmodule InkwellWeb.UserController do
  use InkwellWeb, :controller

  require Logger

  alias Inkwell.Accounts
  alias Inkwell.Avatars
  alias Inkwell.Auth
  alias Inkwell.CustomDomains
  alias Inkwell.Email
  alias Inkwell.Journals
  alias Inkwell.Social

  # POST /api/users/:username/view — increment visitor count
  def increment_views(conn, %{"username" => username}) do
    case Accounts.get_user_by_username(username) do
      nil ->
        conn |> put_status(:not_found) |> json(%{error: "User not found"})

      user ->
        Accounts.increment_visitor_count(user.id)
        json(conn, %{ok: true})
    end
  end

  # GET /api/users/:username — public profile
  def show(conn, %{"username" => username}) do
    viewer = conn.assigns[:current_user]

    case Accounts.get_user_by_username(username) do
      nil ->
        conn |> put_status(:not_found) |> json(%{error: "User not found"})

      # Suspended accounts (spam, abuse) disappear publicly; admins can still look.
      %{blocked_at: blocked_at} when not is_nil(blocked_at) and (is_nil(viewer) or viewer.role != "admin") ->
        conn |> put_status(:not_found) |> json(%{error: "User not found"})

      user ->
        # Counts and archive lists only include what this viewer can read.
        entry_count = Journals.count_entries(user.id, viewer)
        top_friends = Social.list_top_friends(user.id)

        {relationship_status, incoming_request} =
          case conn.assigns[:current_user] do
            nil -> {nil, false}
            %{id: id} when id == user.id -> {nil, false}
            current_user ->
              case Social.get_block_status(current_user.id, user.id) do
                :blocked_by_me -> {"blocked_by_me", false}
                :mutual_block -> {"blocked_by_me", false}
                :blocked_by_them -> {"unavailable", false}
                nil ->
                  case Social.get_relationship(current_user.id, user.id) do
                    {:ok, rel} -> {to_string(rel.status), false}
                    {:error, :not_found} ->
                      # No outgoing relationship — check if they sent us a request
                      has_incoming =
                        case Social.get_relationship(user.id, current_user.id) do
                          {:ok, %{status: :pending}} -> true
                          _ -> false
                        end
                      {nil, has_incoming}
                  end
              end
          end

        entry_years = Journals.list_entry_years(user.id, viewer)
        entry_months = Journals.list_entry_months(user.id, viewer)
        entry_tags = Journals.list_entry_tags(user.id, viewer)
        entry_categories = Journals.list_entry_categories(user.id, viewer)
        pen_pal_count = Social.count_pen_pals(user.id)
        reader_count = Social.count_readers(user.id)
        follower_count = Social.count_followers(user.id)
        following_count = Social.count_following(user.id)
        fediverse_follower_count = Social.count_fediverse_followers(user.id)

        custom_domain = case CustomDomains.get_domain_by_user(user.id) do
          %{status: "active", domain: domain} -> domain
          _ -> nil
        end

        {home, sticker_givers} = Inkwell.StickerGifts.for_page(Inkwell.ProfileHome.for_user(user), user.id)

        conn |> json(%{
          data: user |> render_user() |> Map.put(:profile_home, home),
          meta: %{
            entry_count: entry_count,
            pen_pal_count: pen_pal_count,
            reader_count: reader_count,
            follower_count: follower_count,
            following_count: following_count,
            fediverse_follower_count: fediverse_follower_count,
            relationship_status: relationship_status,
            incoming_request: incoming_request,
            # "letter", "request" (they take letter requests) or nil
            letter_access:
              case Inkwell.Letters.letter_access(conn.assigns[:current_user], user) do
                nil -> nil
                access -> to_string(access)
              end,
            custom_domain: custom_domain,
            # Pen pals who gave the stickers on this page, and whether the viewer may give one.
            sticker_givers: sticker_givers,
            can_give_sticker:
              case conn.assigns[:current_user] do
                %{} = viewer -> Inkwell.StickerGifts.can_give?(viewer, user)
                _ -> false
              end,
            # The signs this writer chose to show this viewer (Inkwell.Astrology), or nil.
            birth_chart_card: Inkwell.Astrology.card_for(user, conn.assigns[:current_user]),
            # The profile shows a ListenBrainz "listening now" card.
            shows_listening: Inkwell.ListenBrainz.profile_username(user) != nil,
            noindex: Inkwell.Journals.held_back_from_search?(user.id),
            top_friends: Enum.map(top_friends, fn {pos, u} ->
              %{position: pos, user: render_user_brief(u)}
            end),
            entry_years: entry_years,
            entry_months: entry_months,
            entry_tags: Enum.map(entry_tags, fn {tag, count} -> %{tag: tag, count: count} end),
            entry_categories: entry_categories
          }
        })
    end
  end

  # GET /api/users/:username/card — the calling card that opens on a name
  def card(conn, %{"username" => username}) do
    with %{} = user <- Accounts.get_user_by_username(username),
         {:ok, card} <- Inkwell.CallingCard.for_viewer(user, conn.assigns[:current_user]) do
      json(conn, %{data: card})
    else
      _ -> conn |> put_status(:not_found) |> json(%{error: "User not found"})
    end
  end

  # GET /api/fediverse/card?handle=user@server — the same for a fediverse account
  def fediverse_card(conn, %{"handle" => handle}) when is_binary(handle) do
    case Inkwell.CallingCard.for_fediverse(handle, conn.assigns[:current_user]) do
      {:ok, card} -> json(conn, %{data: card})
      :error -> conn |> put_status(:not_found) |> json(%{error: "Account not found"})
    end
  end

  def fediverse_card(conn, _), do: conn |> put_status(:bad_request) |> json(%{error: "handle is required"})

  # GET /api/me — current user
  def me(conn, _params) do
    user = conn.assigns.current_user
    json(conn, %{data: render_user_full(user)})
  end

  # PATCH /api/me — update display_name, bio, pronouns, avatar_url, settings
  def update(conn, params) do
    user = conn.assigns.current_user
    is_plus = (user.subscription_tier || "free") == "plus"

    # Free-tier fields (always allowed)
    free_fields = [
      "display_name", "bio", "bio_html", "pronouns", "avatar_url", "avatar_config", "settings",
      "profile_status", "profile_theme", "profile_entry_display",
      "profile_background_url", "profile_banner_url", "avatar_frame",
      "support_url", "support_label",
      "pinned_entry_ids", "social_links",
      "preferred_language", "heard_from", "heard_from_detail"
    ]

    # Plus-only profile customization fields (silently stripped for free users)
    plus_fields = [
      "profile_music", "profile_background_color", "profile_accent_color",
      "profile_foreground_color", "profile_font", "avatar_animation",
      "profile_effect", "profile_effect_intensity"
    ]

    allowed_keys = if is_plus, do: free_fields ++ plus_fields, else: free_fields
    allowed = params |> Map.take(allowed_keys) |> drop_echoed_image_urls()

    case check_image_fields(allowed, user) do
      {:ok, allowed} -> update_profile_fields(conn, user, allowed)
      {:error, message} -> conn |> put_status(:unprocessable_entity) |> json(%{error: message})
    end
  end

  defp update_profile_fields(conn, user, allowed) do

    # When bio_html is sent, sanitize it and auto-derive plain text bio
    allowed =
      case Map.get(allowed, "bio_html") do
        nil -> allowed
        html ->
          sanitized = Inkwell.HtmlSanitizer.sanitize(html)
          plain =
            sanitized
            |> String.replace(~r/<[^>]*>/, "")
            |> String.replace(~r/&[^;]+;/, " ")
            |> String.replace(~r/\s+/, " ")
            |> String.trim()
            |> String.slice(0, 2000)
          allowed |> Map.put("bio_html", sanitized) |> Map.put("bio", plain)
      end

    # Merge settings instead of replacing, so {onboarded: true} doesn't wipe other settings
    allowed =
      case Map.get(allowed, "settings") do
        nil -> allowed
        new_settings when is_map(new_settings) ->
          merged = Map.merge(user.settings || %{}, new_settings)
          merged = merged |> sanitize_redacted_words() |> sanitize_pinned_settings() |> sanitize_mood_theme() |> sanitize_site_look() |> sanitize_feed_seen_at() |> sanitize_listenbrainz_username() |> sanitize_listenbrainz_on_profile() |> sanitize_seasonal_decorations() |> sanitize_calling_cards() |> sanitize_entry_page() |> sanitize_decline_bot_follows() |> sanitize_reading_digest_disabled() |> sanitize_hide_astrology() |> sanitize_setup_answers() |> sanitize_year_page_note()
          Map.put(allowed, "settings", merged)
        _ -> allowed
      end

    case Accounts.update_user_profile(user, allowed) do
      {:ok, updated} ->
        json(conn, %{data: render_user_full(updated)})

      {:error, changeset} ->
        conn
        |> put_status(:unprocessable_entity)
        |> json(%{errors: format_errors(changeset)})
    end
  end

  # PATCH /api/me/username — change username (for onboarding)
  def update_username(conn, %{"username" => username}) do
    user = conn.assigns.current_user

    case Accounts.update_username(user, %{"username" => username}) do
      {:ok, updated} ->
        json(conn, %{data: render_user_full(updated)})

      {:error, changeset} ->
        conn
        |> put_status(:unprocessable_entity)
        |> json(%{errors: format_errors(changeset)})
    end
  end

  # POST /api/me/email — request email change (sends verification to new address)
  def request_email_change(conn, %{"email" => email}) do
    user = conn.assigns.current_user
    email = email |> String.trim() |> String.downcase()

    cond do
      not Regex.match?(~r/^[^\s]+@[^\s]+$/, email) ->
        conn |> put_status(:unprocessable_entity) |> json(%{error: "Invalid email format"})

      email == String.downcase(user.email) ->
        conn |> put_status(:unprocessable_entity) |> json(%{error: "This is already your current email"})

      Accounts.get_user_by_email(email) != nil ->
        conn |> put_status(:conflict) |> json(%{error: "This email is already in use by another account"})

      true ->
        token = Auth.create_email_change_token(user.id, email)
        frontend_url = Application.get_env(:inkwell, :frontend_url, "http://localhost:3000")
        verify_url = "#{frontend_url}/auth/verify-email?token=#{token}"

        case Email.send_email_change_verification(email, verify_url) do
          {:ok, :no_email_configured, url} ->
            json(conn, %{ok: true, dev_verify_url: url})

          {:ok, _} ->
            json(conn, %{ok: true})

          {:error, reason} ->
            Logger.error("Failed to send email change verification: #{inspect(reason)}")
            conn |> put_status(:internal_server_error) |> json(%{error: "Failed to send verification email"})
        end
    end
  end

  def request_email_change(conn, _params) do
    conn |> put_status(:unprocessable_entity) |> json(%{error: "Email is required"})
  end

  # GET /api/discover/writers — recently active public writers (authenticated)
  #
  # ?interests=a,b (or the member's saved ones) puts writers who share one
  # first and says which (`shared`); ?limit= trims the list (setup shows 8).
  def suggested(conn, params) do
    user = conn.assigns.current_user

    interests =
      case Inkwell.Interests.parse(params["interests"]) do
        [] -> Inkwell.Interests.of(user)
        list -> list
      end

    limit =
      case Integer.parse(to_string(params["limit"])) do
        {n, _} when n in 1..12 -> n
        _ -> 12
      end

    # With interests, look at a wider pool so a match further down can rise.
    pool = if interests == [], do: 12, else: 30

    results =
      user.id
      |> Accounts.list_suggested_users(pool)
      |> Inkwell.Interests.rank(interests)
      |> Enum.take(limit)

    # ?first=<username>: the writer whose shared post brought this person here
    # goes first, marked so onboarding can say so.
    first = Accounts.suggested_writer(user.id, params["first"])

    results =
      case first do
        nil -> results
        %{user: fu} -> [Map.put(first, :brought_you, true) | Enum.reject(results, &(&1.user.id == fu.id))]
      end

    data = Enum.map(results, &render_suggested/1)

    json(conn, %{data: data})
  end

  @doc "One suggested writer, as onboarding, the Feed and Explore show them."
  def render_suggested(%{user: u, entry_count: ec, total_ink_count: ic} = r) do
    %{
      brought_you: Map.get(r, :brought_you, false),
      id: u.id,
      username: u.username,
      display_name: u.display_name,
      avatar_url: Avatars.avatar_url(u),
      bio: u.bio,
      bio_html: u.bio_html,
      avatar_frame: u.avatar_frame,
      avatar_animation: u.avatar_animation,
      subscription_tier: Inkwell.SelfHosted.effective_tier(u),
      entry_count: ec,
      ink_count: ic || 0,
      # Interests this writer shares with the reader (setup's people screen).
      shared: Map.get(r, :shared, []),
      new_here: DateTime.diff(DateTime.utc_now(), u.inserted_at, :day) < 30
    }
  end

  # GET /api/username-available?username=foo (public)
  def username_available(conn, %{"username" => username}) do
    available = Accounts.username_available?(username)
    json(conn, %{available: available})
  end

  # GET /api/users/mention-search?q=prefix — search users by username prefix for @mentions
  def mention_search(conn, %{"q" => q}) do
    viewer = conn.assigns[:current_user]
    blocked_ids = if viewer, do: Social.get_blocked_user_ids(viewer.id), else: []
    users = Accounts.search_users_by_prefix(q, 8, blocked_ids)
    json(conn, %{data: users})
  end

  def mention_search(conn, _params) do
    json(conn, %{data: []})
  end

  # POST /api/me/avatar — upload avatar image (accepts base64 JSON body)
  # Body: { "image": "data:image/png;base64,..." }
  def upload_avatar(conn, %{"image" => image_data}) when is_binary(image_data) do
    user = conn.assigns.current_user

    # Validate it's a data URI with a supported image type
    case Inkwell.Images.parse_data_uri(image_data, 2_100_000, Inkwell.Images.classic_types()) do
      {:ok, %{data_uri: data_uri}} ->
        case Accounts.update_user_profile(user, %{"avatar_url" => data_uri}) do
          {:ok, updated} ->
            json(conn, %{data: render_user_full(updated)})

          {:error, _changeset} ->
            conn
            |> put_status(:unprocessable_entity)
            |> json(%{error: "Could not save avatar"})
        end

      {:error, :too_large} ->
        conn
        |> put_status(:unprocessable_entity)
        |> json(%{error: "Image too large — max 2MB"})

      {:error, _} ->
        conn
        |> put_status(:unprocessable_entity)
        |> json(%{error: "Invalid image — must be a PNG, JPEG, GIF or WebP data:image/... URI"})
    end
  end

  def upload_avatar(conn, _params) do
    conn |> put_status(:unprocessable_entity) |> json(%{error: "Missing image parameter"})
  end

  # PATCH /api/me/profile — update profile_html and profile_css (Plus only)
  def update_profile(conn, params) do
    user = conn.assigns.current_user

    has_html = Map.has_key?(params, "profile_html") and params["profile_html"] not in [nil, ""]
    has_css = Map.has_key?(params, "profile_css") and params["profile_css"] not in [nil, ""]

    # Custom HTML/CSS is Plus-only
    if (has_html or has_css) and (user.subscription_tier || "free") != "plus" do
      conn
      |> put_status(:forbidden)
      |> json(%{error: "Custom HTML and CSS require an Inkwell Plus subscription"})
    else
      allowed = Map.take(params, ["profile_html", "profile_css"])

      # Sanitize HTML and CSS server-side
      allowed =
        case Map.get(allowed, "profile_html") do
          nil -> allowed
          html -> Map.put(allowed, "profile_html", sanitize_profile_html(html))
        end

      allowed =
        case Map.get(allowed, "profile_css") do
          nil -> allowed
          css -> Map.put(allowed, "profile_css", Inkwell.HtmlSanitizer.sanitize_css(css))
        end

      case Accounts.update_user_profile(user, allowed) do
        {:ok, updated} ->
          json(conn, %{data: render_user_full(updated)})

        {:error, changeset} ->
          conn
          |> put_status(:unprocessable_entity)
          |> json(%{errors: format_errors(changeset)})
      end
    end
  end

  # POST /api/me/background — upload profile background image (Plus only)
  def upload_background(conn, %{"image" => image_data}) when is_binary(image_data) do
    user = conn.assigns.current_user

    # Background image upload is Plus-only
    if (user.subscription_tier || "free") != "plus" do
      conn
      |> put_status(:forbidden)
      |> json(%{error: "Background image upload requires an Inkwell Plus subscription"})
    else
      upload_background_impl(conn, user, image_data)
    end
  end

  def upload_background(conn, _params) do
    conn |> put_status(:unprocessable_entity) |> json(%{error: "Missing image parameter"})
  end

  defp upload_background_impl(conn, user, image_data) do
    case Inkwell.Images.parse_data_uri(image_data, 5_250_000, Inkwell.Images.classic_types()) do
      {:ok, %{data_uri: data_uri}} ->
        case Accounts.update_user_profile(user, %{"profile_background_url" => data_uri}) do
          {:ok, updated} ->
            json(conn, %{data: render_user_full(updated)})

          {:error, _changeset} ->
            conn
            |> put_status(:unprocessable_entity)
            |> json(%{error: "Could not save background image"})
        end

      {:error, :too_large} ->
        conn
        |> put_status(:unprocessable_entity)
        |> json(%{error: "Image too large — max 5MB"})

      {:error, _} ->
        conn
        |> put_status(:unprocessable_entity)
        |> json(%{error: "Invalid image — must be a PNG, JPEG, GIF or WebP data:image/... URI"})
    end
  end

  # POST /api/me/banner — upload profile banner/header image (free for all users)
  def upload_banner(conn, %{"image" => image_data}) when is_binary(image_data) do
    user = conn.assigns.current_user

    case Inkwell.Images.parse_data_uri(image_data, 5_250_000, Inkwell.Images.classic_types()) do
      {:ok, %{data_uri: data_uri}} ->
        case Accounts.update_user_profile(user, %{"profile_banner_url" => data_uri}) do
          {:ok, updated} ->
            json(conn, %{data: render_user_full(updated)})

          {:error, _changeset} ->
            conn
            |> put_status(:unprocessable_entity)
            |> json(%{error: "Could not save banner"})
        end

      {:error, :too_large} ->
        conn
        |> put_status(:unprocessable_entity)
        |> json(%{error: "Image too large — max 5MB"})

      {:error, _} ->
        conn
        |> put_status(:unprocessable_entity)
        |> json(%{error: "Invalid image — must be a PNG, JPEG, GIF or WebP data:image/... URI"})
    end
  end

  def upload_banner(conn, _params) do
    conn |> put_status(:unprocessable_entity) |> json(%{error: "Missing image parameter"})
  end

  # GET /api/avatars/:username — serve avatar as image (public, for federation)
  def serve_avatar(conn, %{"username" => username}) do
    case Accounts.get_user_by_username(username) do
      nil ->
        conn |> put_status(:not_found) |> json(%{error: "Not found"})

      %{avatar_url: url} when url in [nil, ""] ->
        conn |> put_status(:not_found) |> json(%{error: "No avatar"})

      %{avatar_url: avatar_url, updated_at: updated_at} ->
        serve_data_uri_image(conn, avatar_url, updated_at)
    end
  end

  # GET /api/banners/:username — serve banner as image (public, for federation)
  def serve_banner(conn, %{"username" => username}) do
    case Accounts.get_user_by_username(username) do
      nil ->
        conn |> put_status(:not_found) |> json(%{error: "Not found"})

      %{profile_banner_url: url} when url in [nil, ""] ->
        conn |> put_status(:not_found) |> json(%{error: "No banner"})

      user ->
        serve_data_uri_image(conn, user.profile_banner_url, user.updated_at)
    end
  end

  # GET /api/backgrounds/:username — the profile background image (public)
  def serve_background(conn, %{"username" => username}) do
    case Accounts.get_user_by_username(username) do
      nil ->
        conn |> put_status(:not_found) |> json(%{error: "Not found"})

      %{profile_background_url: url} when url in [nil, ""] ->
        conn |> put_status(:not_found) |> json(%{error: "No background"})

      user ->
        serve_data_uri_image(conn, user.profile_background_url, user.updated_at)
    end
  end

  # Only PNG, JPEG, GIF and WebP are ever served (Inkwell.Images); anything
  # else stored here would 404 rather than go out under its own claimed type.
  defp serve_data_uri_image(conn, data_uri, updated_at) do
    case Inkwell.Images.decode_stored(data_uri) do
      {:ok, content_type, binary} ->
        etag = :crypto.hash(:md5, "#{updated_at}") |> Base.encode16(case: :lower)
        ext = String.replace(content_type, "image/", "")

        conn
        |> put_resp_content_type(content_type)
        # 7 days fresh + 1 day stale-while-revalidate. Avatars/banners
        # rarely change; the etag still allows revalidation when they do.
        |> put_resp_header(
          "cache-control",
          "public, max-age=604800, stale-while-revalidate=86400"
        )
        |> put_resp_header("etag", ~s("#{etag}"))
        |> put_resp_header("content-disposition", "inline; filename=\"image.#{ext}\"")
        |> Inkwell.Images.secure_headers()
        |> send_resp(200, binary)

      :error ->
        conn |> put_status(:not_found) |> json(%{error: "No image"})
    end
  end

  # DELETE /api/me — permanently delete the current user's account
  def delete_account(conn, %{"username" => confirmation_username}) do
    user = conn.assigns.current_user

    if String.downcase(confirmation_username) == String.downcase(user.username) do
      case Accounts.delete_account(user) do
        {:ok, _} ->
          json(conn, %{ok: true})

        {:error, _reason} ->
          conn
          |> put_status(:internal_server_error)
          |> json(%{error: "Failed to delete account. Please try again."})
      end
    else
      conn
      |> put_status(:unprocessable_entity)
      |> json(%{error: "Username confirmation does not match."})
    end
  end

  def delete_account(conn, _params) do
    conn
    |> put_status(:unprocessable_entity)
    |> json(%{error: "Username confirmation is required."})
  end

  # POST /api/me/post-email/enable — generate a post-by-email address (Plus only)
  def enable_post_email(conn, _params) do
    user = conn.assigns.current_user

    cond do
      not Inkwell.PostByEmail.available?() ->
        conn |> put_status(:service_unavailable) |> json(%{error: "Post by Email isn't set up on this server."})

      (user.subscription_tier || "free") != "plus" ->
        conn |> put_status(:forbidden) |> json(%{error: "Post by Email requires an Inkwell Plus subscription"})

      true ->
        case Accounts.enable_post_by_email(user) do
          {:ok, updated} ->
            json(conn, %{ok: true, post_email_address: "post+#{updated.post_email_token}@#{Inkwell.PostByEmail.domain()}"})

          {:error, _changeset} ->
            conn |> put_status(:internal_server_error) |> json(%{error: "Could not enable post by email"})
        end
    end
  end

  # POST /api/me/post-email/disable — remove post-by-email address
  def disable_post_email(conn, _params) do
    user = conn.assigns.current_user

    case Accounts.disable_post_by_email(user) do
      {:ok, _updated} ->
        json(conn, %{ok: true})

      {:error, _changeset} ->
        conn |> put_status(:internal_server_error) |> json(%{error: "Could not disable post by email"})
    end
  end

  # POST /api/me/post-email/regenerate — get a new post-by-email address
  def regenerate_post_email(conn, _params) do
    user = conn.assigns.current_user

    cond do
      not Inkwell.PostByEmail.available?() ->
        conn |> put_status(:service_unavailable) |> json(%{error: "Post by Email isn't set up on this server."})

      (user.subscription_tier || "free") != "plus" ->
        conn |> put_status(:forbidden) |> json(%{error: "Post by Email requires an Inkwell Plus subscription"})

      true ->
        case Accounts.regenerate_post_email_token(user) do
          {:ok, updated} ->
            json(conn, %{ok: true, post_email_address: "post+#{updated.post_email_token}@#{Inkwell.PostByEmail.domain()}"})

          {:error, _changeset} ->
            conn |> put_status(:internal_server_error) |> json(%{error: "Could not regenerate address"})
        end
    end
  end

  # ── Renderers ────────────────────────────────────────────────────────────

  def render_user(user) do
    %{
      id: user.id,
      username: user.username,
      display_name: user.display_name,
      bio: user.bio,
      bio_html: user.bio_html,
      pronouns: user.pronouns,
      avatar_url: Avatars.avatar_url(user),
      avatar_config: user.avatar_config,
      ap_id: user.ap_id,
      subscription_tier: Inkwell.SelfHosted.effective_tier(user),
      founding_member_number: user.founding_member_number,
      created_at: user.inserted_at,
      profile_html: user.profile_html,
      profile_css: user.profile_css,
      profile_music: user.profile_music,
      # Links, not the stored image: these were inlined into every profile
      # response (and entry pages, which carry the author) at up to 5 MB each.
      profile_background_url: Avatars.background_url(user),
      profile_background_color: user.profile_background_color,
      profile_accent_color: user.profile_accent_color,
      profile_foreground_color: user.profile_foreground_color,
      profile_font: user.profile_font,
      profile_layout: user.profile_layout,
      profile_widgets: user.profile_widgets,
      profile_banner_url: Avatars.banner_url(user),
      profile_status: user.profile_status,
      profile_theme: user.profile_theme,
      profile_entry_display: user.profile_entry_display || "cards",
      avatar_frame: user.avatar_frame,
      avatar_animation: user.avatar_animation,
      mood_theme: (user.settings || %{})["mood_theme"],
      profile_effect: user.profile_effect,
      profile_effect_intensity: user.profile_effect_intensity,
      newsletter_enabled: user.newsletter_enabled || false,
      newsletter_name: user.newsletter_name,
      newsletter_description: user.newsletter_description,
      subscriber_count: Inkwell.Newsletter.count_subscribers(user.id),
      support_url: user.support_url,
      support_label: user.support_label,
      stripe_connect_enabled: user.stripe_connect_enabled || false,
      pinned_entry_ids: user.pinned_entry_ids || [],
      social_links: user.social_links || %{},
      ink_donor_status: user.ink_donor_status,
      ink_donor_amount_cents: user.ink_donor_amount_cents,
      visitor_count: user.visitor_count || 0,
      has_writer_plan: Inkwell.WriterSubscriptions.has_active_plan?(user.id),
      preferred_language: user.preferred_language,
      entries_per_page: (user.settings || %{})["entries_per_page"]
    }
  end

  def render_user_brief(user) do
    %{
      id: user.id,
      username: user.username,
      display_name: user.display_name,
      avatar_url: Avatars.avatar_url(user),
      avatar_frame: user.avatar_frame,
      avatar_animation: user.avatar_animation
    }
  end

  defp render_user_full(user) do
    domain = Inkwell.PostByEmail.domain()
    post_email_enabled = not is_nil(user.post_email_token) and not is_nil(domain)

    user
    |> render_user()
    |> Map.merge(%{
      email: user.email,
      vouched: user.vouched_at != nil,
      profile_home: user |> Inkwell.ProfileHome.for_user() |> Inkwell.StickerGifts.for_page(user.id) |> elem(0),
      profile_html: user.profile_html,
      profile_css: user.profile_css,
      settings: user.settings,
      subscription_status: user.subscription_status || "none",
      subscription_expires_at: user.subscription_expires_at,
      stripe_connect_account_id: user.stripe_connect_account_id,
      stripe_connect_onboarded: user.stripe_connect_onboarded || false,
      sends_this_month: Inkwell.Newsletter.count_sends_this_month(user.id),
      send_limit: Inkwell.Newsletter.send_limit(Inkwell.SelfHosted.effective_tier(user)),
      newsletter_mode: user.newsletter_mode || "each",
      newsletter_digest_count: user.newsletter_digest_count,
      post_email_available: not is_nil(domain),
      post_email_enabled: post_email_enabled,
      post_email_address: if(post_email_enabled, do: "post+#{user.post_email_token}@#{domain}", else: nil)
    })
  end

  defp sanitize_profile_html(html) do
    Inkwell.HtmlSanitizer.sanitize_profile(html)
  end

  # Responses carry avatars and banners as `/api/avatars/:username?v=…` links
  # (Inkwell.Avatars), not the stored data URI. Forms that load the profile
  # and PATCH it back echo that link, which used to overwrite the stored image
  # with a URL pointing at itself — the avatar then 404'd for everyone. Such a
  # value means "unchanged", so drop it. Uploads use their own endpoints;
  # clearing is still `nil` / "".
  # Avatars, banners and backgrounds set through PATCH /api/me must be real
  # PNG/JPEG/GIF/WebP images (Inkwell.Images), like the upload endpoints.
  # Until 2026-10-06 any string was stored, and /api/avatars/:username served
  # it under whatever type it claimed, so an SVG "avatar" with a script in it
  # would have run on inkwell.social. Clearing (nil / "") is still allowed,
  # and a value equal to what's stored is left alone, so forms that echo the
  # current image back never fail on an older upload.
  @image_fields [
    {"avatar_url", :avatar_url, 2_100_000},
    {"profile_banner_url", :profile_banner_url, 5_250_000},
    {"profile_background_url", :profile_background_url, 5_250_000}
  ]

  defp check_image_fields(params, user) do
    Enum.reduce_while(@image_fields, {:ok, params}, fn {key, field, max}, {:ok, acc} ->
      case Map.fetch(acc, key) do
        :error ->
          {:cont, {:ok, acc}}

        {:ok, value} when value in [nil, ""] ->
          {:cont, {:ok, acc}}

        {:ok, value} ->
          cond do
            value == Map.get(user, field) ->
              {:cont, {:ok, Map.delete(acc, key)}}

            true ->
              case Inkwell.Images.parse_data_uri(value, max, Inkwell.Images.classic_types()) do
                {:ok, %{data_uri: uri}} ->
                  {:cont, {:ok, Map.put(acc, key, uri)}}

                {:error, :too_large} ->
                  {:halt, {:error, "That image is too large."}}

                {:error, _} ->
                  {:halt, {:error, "Images must be PNG, JPEG, GIF or WebP files."}}
              end
          end
      end
    end)
  end

  defp drop_echoed_image_urls(params) do
    Enum.reduce(["avatar_url", "profile_banner_url", "profile_background_url"], params, fn key, acc ->
      case Map.get(acc, key) do
        url when is_binary(url) ->
          if Regex.match?(~r{^(https?://[^/]+)?/api/(avatars|banners|backgrounds)/}, url),
            do: Map.delete(acc, key),
            else: acc

        _ ->
          acc
      end
    end)
  end

  # Mood icon theme (Classic pixel faces or Ink). Anything else falls back to
  # the default by being dropped.
  defp sanitize_mood_theme(%{"mood_theme" => theme} = settings) when theme in ["classic", "ink", "emoji"], do: settings
  defp sanitize_mood_theme(settings), do: Map.delete(settings, "mood_theme")

  # How the writer's entry pages look (first letter, ink, paper, ending).
  defp sanitize_entry_page(%{"entry_page" => page} = settings) when is_map(page),
    do: Map.put(settings, "entry_page", Inkwell.EntryPage.clean(page))

  defp sanitize_entry_page(settings), do: Map.delete(settings, "entry_page")

  # The writer's ListenBrainz account, for "Listening to" (Inkwell.ListenBrainz).
  defp sanitize_listenbrainz_username(%{"listenbrainz_username" => name} = settings) do
    case Inkwell.ListenBrainz.clean_username(name) do
      nil -> Map.delete(settings, "listenbrainz_username")
      clean -> Map.put(settings, "listenbrainz_username", clean)
    end
  end

  defp sanitize_listenbrainz_username(settings), do: settings

  defp sanitize_listenbrainz_on_profile(%{"listenbrainz_on_profile" => v} = settings) when is_boolean(v), do: settings
  defp sanitize_listenbrainz_on_profile(settings), do: Map.delete(settings, "listenbrainz_on_profile")

  # Holiday decorations (apps/web/src/lib/seasons.ts): on unless false.
  defp sanitize_seasonal_decorations(%{"seasonal_decorations" => v} = settings) when is_boolean(v), do: settings
  defp sanitize_seasonal_decorations(settings), do: Map.delete(settings, "seasonal_decorations")

  # Calling cards when the pointer rests on a name: on unless false.
  defp sanitize_hide_astrology(%{"hide_astrology" => true} = settings), do: settings
  defp sanitize_hide_astrology(settings), do: Map.delete(settings, "hide_astrology")

  # "Bring my page back on December 31" (Inkwell.YearPages).
  defp sanitize_year_page_note(%{"year_page_note" => v} = settings) when is_boolean(v), do: settings
  defp sanitize_year_page_note(settings), do: Map.delete(settings, "year_page_note")

  # Setup (/welcome): what the member is into, what they came for, and the
  # furthest screen they reached. Only known ids are kept.
  defp sanitize_setup_answers(settings) do
    settings
    |> clean_setup_list("interests", &Inkwell.Interests.clean/1)
    |> clean_setup_list("here_for", &Inkwell.Interests.clean_here_for/1)
    |> then(fn s ->
      case Map.get(s, "onboarding_step") do
        nil -> s
        step -> if Inkwell.Interests.step?(step), do: s, else: Map.delete(s, "onboarding_step")
      end
    end)
  end

  defp clean_setup_list(settings, key, clean) do
    case Map.get(settings, key) do
      nil -> settings
      value -> Map.put(settings, key, clean.(value))
    end
  end

  defp sanitize_calling_cards(%{"calling_cards" => v} = settings) when is_boolean(v), do: settings
  defp sanitize_calling_cards(settings), do: Map.delete(settings, "calling_cards")

  # Turn down follows from fediverse accounts marked as bots.
  defp sanitize_decline_bot_follows(%{"decline_bot_follows" => v} = settings) when is_boolean(v), do: settings
  defp sanitize_decline_bot_follows(settings), do: Map.delete(settings, "decline_bot_follows")

  # The weekly reading email's off switch (Inkwell.ReadingDigest).
  defp sanitize_reading_digest_disabled(%{"reading_digest_disabled" => v} = settings) when is_boolean(v), do: settings
  defp sanitize_reading_digest_disabled(settings), do: Map.delete(settings, "reading_digest_disabled")

  # Reader's look & feel: "modern" (default) or "classic" (the 2004 view).
  defp sanitize_site_look(%{"site_look" => look} = settings) when look in ["modern", "classic"], do: settings
  defp sanitize_site_look(settings), do: Map.delete(settings, "site_look")

  # How far the reader has read their Feed (the "New" marks). An ISO timestamp.
  defp sanitize_feed_seen_at(%{"feed_seen_at" => at} = settings) when is_binary(at) do
    case DateTime.from_iso8601(at) do
      {:ok, dt, _} -> Map.put(settings, "feed_seen_at", DateTime.to_iso8601(dt))
      _ -> Map.delete(settings, "feed_seen_at")
    end
  end
  defp sanitize_feed_seen_at(%{"feed_seen_at" => _} = settings), do: Map.delete(settings, "feed_seen_at")
  defp sanitize_feed_seen_at(settings), do: settings

  defp sanitize_redacted_words(settings) do
    case Map.get(settings, "redacted_words") do
      nil -> settings
      words when is_list(words) ->
        cleaned =
          words
          |> Enum.map(fn
            w when is_binary(w) -> w |> String.trim() |> String.downcase() |> String.slice(0, 100)
            _ -> ""
          end)
          |> Enum.reject(&(&1 == ""))
          |> Enum.uniq()
          |> Enum.take(100)
        Map.put(settings, "redacted_words", cleaned)
      _ ->
        Map.delete(settings, "redacted_words")
    end
  end

  # Quick-access cards pinned on the settings overview. The settings map takes
  # arbitrary keys, so bound this one rather than storing whatever is sent.
  defp sanitize_pinned_settings(settings) do
    case Map.get(settings, "pinned_settings") do
      nil ->
        settings

      ids when is_list(ids) ->
        cleaned =
          ids
          |> Enum.filter(&is_binary/1)
          |> Enum.map(&String.slice(&1, 0, 64))
          |> Enum.reject(&(&1 == ""))
          |> Enum.uniq()
          |> Enum.take(6)

        Map.put(settings, "pinned_settings", cleaned)

      _ ->
        Map.delete(settings, "pinned_settings")
    end
  end

  defp format_errors(changeset) do
    Ecto.Changeset.traverse_errors(changeset, fn {msg, opts} ->
      Regex.replace(~r"%{(\w+)}", msg, fn _, key ->
        opts |> Keyword.get(String.to_existing_atom(key), key) |> to_string()
      end)
    end)
  end
end
