defmodule Inkwell.Accounts do
  import Ecto.Query
  alias Inkwell.Repo
  alias Inkwell.Accounts.{User, UserIcon, Notification}

  def get_user!(id), do: Repo.get!(User, id)

  def get_user_by_username(username) do
    Repo.get_by(User, username: username)
  end

  def get_user_by_email(email) do
    Repo.get_by(User, email: email)
  end

  def increment_visitor_count(user_id) do
    from(u in User, where: u.id == ^user_id)
    |> Repo.update_all(inc: [visitor_count: 1])
  end

  # Inactivity thresholds (days)
  @inactive_with_posts_days 30
  @inactive_no_posts_days 14

  def touch_last_active(user_id) do
    from(u in User, where: u.id == ^user_id)
    |> Repo.update_all(set: [last_active_at: DateTime.utc_now()])
  end

  @doc "Returns a WHERE clause that filters out inactive users via subquery."
  def active_user_ids_subquery do
    now = DateTime.utc_now()
    cutoff_with_posts = DateTime.add(now, -@inactive_with_posts_days, :day)
    cutoff_no_posts = DateTime.add(now, -@inactive_no_posts_days, :day)

    has_posts_ids =
      from(e in Inkwell.Journals.Entry,
        where: e.status == :published,
        select: e.user_id,
        distinct: true
      )

    from(u in User,
      where:
        is_nil(u.last_active_at) or
        (u.id in subquery(has_posts_ids) and u.last_active_at >= ^cutoff_with_posts) or
        (u.id not in subquery(has_posts_ids) and u.last_active_at >= ^cutoff_no_posts),
      select: u.id
    )
  end

  def inactive_cutoff_date do
    DateTime.add(DateTime.utc_now(), -@inactive_no_posts_days, :day)
  end

  @doc "Check if a specific user is inactive (two-tier threshold)."
  def user_inactive?(user) do
    case user.last_active_at do
      nil -> true
      last_active ->
        has_posts = Repo.exists?(
          from(e in Inkwell.Journals.Entry,
            where: e.user_id == ^user.id and e.status == :published)
        )
        cutoff_days = if has_posts, do: @inactive_with_posts_days, else: @inactive_no_posts_days
        DateTime.diff(DateTime.utc_now(), last_active, :day) >= cutoff_days
    end
  end

  def create_user(attrs) do
    %User{}
    |> User.registration_changeset(attrs)
    |> Repo.insert()
  end

  def set_terms_accepted(%User{} = user) do
    user
    |> Ecto.Changeset.change(%{terms_accepted_at: DateTime.utc_now()})
    |> Repo.update()
  end

  # Fields that appear in the ActivityPub actor; changing one tells followers'
  # servers so they don't keep showing the old avatar, name or bio.
  @federated_profile_fields [:display_name, :bio, :bio_html, :avatar_url, :profile_banner_url, :social_links]

  def update_user_profile(%User{} = user, attrs) do
    changeset = User.profile_changeset(user, attrs)
    federated? = Enum.any?(@federated_profile_fields, &Map.has_key?(changeset.changes, &1))

    changeset
    |> Repo.update()
    |> tap_ok(fn updated ->
      enqueue_search_index_user(updated)

      if federated? and is_binary(updated.username),
        do: Inkwell.Federation.Workers.FanOutWorker.enqueue_profile_update(updated.id)

      # Spam accounts often never post; the pitch is in the bio. A new
      # account's bio and links get the same check as its first posts.
      if Enum.any?([:bio, :bio_html, :social_links], &Map.has_key?(changeset.changes, &1)) and
           Inkwell.Moderation.RequestGate.new_account?(updated),
         do: Inkwell.Workers.AutoModerationWorker.enqueue_user(updated.id)
    end)
  end

  def update_user_email(%User{} = user, new_email) do
    user
    |> User.email_changeset(%{email: new_email})
    |> Repo.update()
  end

  def update_username(%User{} = user, attrs) do
    user
    |> User.username_changeset(attrs)
    |> Repo.update()
    |> tap_ok(fn updated ->
      enqueue_search_index_user(updated)
      # Re-index all user's entries (author_username changed)
      enqueue_search_reindex_user_entries(updated.id)
    end)
  end

  def username_available?(username) do
    not User.reserved_username?(username) and
      not Repo.exists?(from u in User, where: u.username == ^username)
  end

  @doc """
  A free username made from `base` (an email local part, a fediverse or
  Bluesky handle): invalid characters become "_", then digits are added
  until it's free and not reserved, falling back to a generated name.
  """
  def available_username(base) when is_binary(base) do
    base = base |> String.replace(~r/[^a-zA-Z0-9_]/, "_") |> String.slice(0, 25)
    base = if String.length(base) < 3, do: base <> "_user", else: base
    pick_username(base, 0)
  end

  defp pick_username(_base, attempts) when attempts >= 5, do: "user_#{:rand.uniform(999_999)}"

  defp pick_username(base, attempts) do
    candidate = if attempts == 0, do: base, else: "#{base}_#{:rand.uniform(9999)}"

    if String.match?(candidate, ~r/^[a-zA-Z0-9_]{3,30}$/) and username_available?(candidate),
      do: candidate,
      else: pick_username(base, attempts + 1)
  end

  @doc "Search users by username prefix for @mention autocomplete. Returns up to `limit` users."
  # @mention autocomplete. Matches the start of a username or of any word in the
  # display name. Deliberately no activity filter: someone who hasn't signed in
  # lately is exactly who a friend wants to tag to bring them back. Suspended
  # accounts (spam) and the relay machine actor are left out.
  def search_users_by_prefix(prefix, limit \\ 10, exclude_ids \\ []) do
    prefix = prefix |> String.trim() |> String.trim_leading("@") |> String.downcase()

    if String.length(prefix) < 1 do
      []
    else
      escaped = String.replace(prefix, ~r/([\\%_])/, "\\\\\\1")
      starts = "#{escaped}%"
      word_starts = "% #{escaped}%"

      query =
        User
        |> where([u], not is_nil(u.username))
        |> where([u], is_nil(u.blocked_at))
        |> where([u], u.username != ^Inkwell.Federation.InstanceActor.username())
        |> where(
          [u],
          like(fragment("lower(?)", u.username), ^starts) or
            ilike(u.display_name, ^starts) or
            ilike(u.display_name, ^word_starts)
        )
        |> order_by([u],
          asc: fragment("CASE WHEN lower(?) LIKE ? THEN 0 ELSE 1 END", u.username, ^starts),
          asc: fragment("length(?)", u.username),
          asc: u.username
        )
        |> limit(^limit)
        |> select([u], %{
          id: u.id,
          username: u.username,
          display_name: u.display_name,
          avatar_url: u.avatar_url,
          updated_at: u.updated_at
        })

      query =
        if exclude_ids != [] do
          where(query, [u], u.id not in ^exclude_ids)
        else
          query
        end

      query
      |> Repo.all()
      |> Enum.map(fn u ->
        u
        |> Map.put(:avatar_url, Inkwell.Avatars.avatar_url(u))
        |> Map.delete(:updated_at)
      end)
    end
  end

  # Returns recently active public writers, excluding current user and anyone already followed/pending.
  # Sorted by entry count + total ink count (quality proxy). Requires min 3 published entries.
  @doc """
  One named writer to suggest first during onboarding: the writer whose shared
  post brought this person to Inkwell (`/get-started?follow=`). Same shape as
  `list_suggested_users/2`; nil when they're unknown, suspended, the viewer,
  blocked either way, or already followed.
  """
  def suggested_writer(current_user_id, username) when is_binary(username) do
    with %User{} = u <- get_user_by_username(username),
         true <- u.id != current_user_id and is_nil(u.blocked_at),
         false <- Inkwell.Social.is_blocked_between?(current_user_id, u.id),
         false <-
           Repo.exists?(
             from r in Inkwell.Social.Relationship,
               where:
                 r.follower_id == ^current_user_id and r.following_id == ^u.id and
                   r.status in [:pending, :accepted]
           ) do
      {count, inks} =
        Repo.one(
          from e in Inkwell.Journals.Entry,
            where: e.user_id == ^u.id and e.status == :published and e.privacy == :public,
            select: {count(e.id), sum(coalesce(e.ink_count, 0))}
        )

      %{user: u, entry_count: count, total_ink_count: inks || 0}
    else
      _ -> nil
    end
  end

  def suggested_writer(_current_user_id, _username), do: nil

  @doc """
  Writers to suggest following: onboarding's "Discover writers", the empty
  Feed and Explore's "Writers to meet". `viewer_id` may be nil (signed out).

  Leaves out the viewer, anyone they follow or asked to follow, blocks either
  way, suspended and spam-limited accounts, and new accounts that post outside
  links but have never interacted with anyone (the homepage showcase rule), so
  nothing here is a link farm.

  Options: `order: :popular` (default: entries + inks) or `:recent` (latest
  public entry first, so the list changes as people write); `pad: true`
  (default) tops the list up with recent signups who haven't written yet,
  which only makes sense in onboarding.
  """
  def list_suggested_users(viewer_id, limit \\ 12, opts \\ []) do
    order = Keyword.get(opts, :order, :popular)
    pad? = Keyword.get(opts, :pad, true)

    # Built as a plain list, not `NOT IN (subquery)`: follows of fediverse
    # accounts have a NULL following_id, and NOT IN against a list holding a
    # NULL matches nothing, so anyone following a Mastodon account got no
    # suggestions at all (until 2026-09-25).
    excluded =
      if viewer_id do
        following =
          Repo.all(
            from r in Inkwell.Social.Relationship,
              where: r.follower_id == ^viewer_id and r.status in [:pending, :accepted],
              where: not is_nil(r.following_id),
              select: r.following_id
          )

        [viewer_id | following] ++ Inkwell.Social.get_blocked_user_ids(viewer_id)
      else
        []
      end

    hidden = Inkwell.Journals.hidden_from_discovery_user_ids()
    link_farms = Inkwell.Journals.showcase_excluded_user_ids()
    active_cutoff = DateTime.add(DateTime.utc_now(), -@inactive_with_posts_days, :day)

    writers = fn min_entries, not_ids, count ->
      query =
        from u in User,
          join: e in Inkwell.Journals.Entry, on: e.user_id == u.id,
          where: e.status == :published and e.privacy == :public,
          where: u.id not in ^not_ids,
          where: u.id not in subquery(hidden),
          where: u.id not in subquery(link_farms),
          where: is_nil(u.blocked_at),
          where: u.last_active_at >= ^active_cutoff or is_nil(u.last_active_at),
          group_by: u.id,
          having: count(e.id) >= ^min_entries,
          limit: ^count,
          select: %{user: u, entry_count: count(e.id), total_ink_count: sum(coalesce(e.ink_count, 0))}

      query =
        case order do
          :recent -> order_by(query, [_u, e], desc: max(e.published_at))
          _ -> order_by(query, [_u, e], desc: count(e.id) + sum(coalesce(e.ink_count, 0)))
        end

      Repo.all(query)
    end

    # Writers with 3+ public entries first, then anyone who has published.
    results = writers.(3, excluded, limit)

    results =
      if length(results) < limit do
        results ++ writers.(1, excluded ++ Enum.map(results, & &1.user.id), limit - length(results))
      else
        results
      end

    # Onboarding only: pad with recently joined people (no entries yet).
    if pad? and length(results) < limit do
      no_posts_cutoff = DateTime.add(DateTime.utc_now(), -@inactive_no_posts_days, :day)
      not_ids = excluded ++ Enum.map(results, & &1.user.id)

      fallback =
        from u in User,
          where: u.id not in ^not_ids,
          where: u.id not in subquery(hidden),
          where: is_nil(u.blocked_at),
          where: not is_nil(u.username),
          where: u.username != ^Inkwell.Federation.InstanceActor.username(),
          where: u.last_active_at >= ^no_posts_cutoff or is_nil(u.last_active_at),
          order_by: [desc: u.inserted_at],
          limit: ^(limit - length(results)),
          select: u

      results ++ Enum.map(Repo.all(fallback), fn u -> %{user: u, entry_count: 0, total_ink_count: 0} end)
    else
      results
    end
  end

  # Post by Email

  @doc "Enable post by email — generates a unique token."
  def enable_post_by_email(%User{} = user) do
    token = generate_post_email_token()

    user
    |> Ecto.Changeset.change(%{post_email_token: token})
    |> Repo.update()
  end

  @doc "Disable post by email — clears the token."
  def disable_post_by_email(%User{} = user) do
    user
    |> Ecto.Changeset.change(%{post_email_token: nil})
    |> Repo.update()
  end

  @doc "Regenerate the post email token (invalidates old address)."
  def regenerate_post_email_token(%User{} = user) do
    token = generate_post_email_token()

    user
    |> Ecto.Changeset.change(%{post_email_token: token})
    |> Repo.update()
  end

  @doc "Look up a user by their post email token."
  def get_user_by_post_email_token(token) when is_binary(token) do
    Repo.get_by(User, post_email_token: token)
  end
  def get_user_by_post_email_token(_), do: nil

  defp generate_post_email_token do
    :crypto.strong_rand_bytes(9) |> Base.url_encode64(padding: false)
  end

  # User Icons

  def list_user_icons(user_id) do
    UserIcon
    |> where(user_id: ^user_id)
    |> order_by(:sort_order)
    |> Repo.all()
  end

  def create_user_icon(attrs) do
    %UserIcon{}
    |> UserIcon.changeset(attrs)
    |> Repo.insert()
  end

  def delete_user_icon(%UserIcon{} = icon) do
    Repo.delete(icon)
  end

  # Notifications

  def list_notifications(user_id, opts \\ []) do
    page = Keyword.get(opts, :page, 1)
    per_page = Keyword.get(opts, :per_page, 20)

    Notification
    |> where(user_id: ^user_id)
    |> then(fn q -> if Keyword.get(opts, :unread_only), do: where(q, read: false), else: q end)
    |> order_by(desc: :inserted_at)
    # :peek fetches one extra row so a caller can tell whether more exist.
    |> limit(^(per_page + if(Keyword.get(opts, :peek), do: 1, else: 0)))
    |> offset(^((page - 1) * per_page))
    |> preload(:actor)
    |> Repo.all()
  end

  @doc """
  Check if a notification with the same user/type/actor/target was created recently.
  Used to prevent duplicate notifications from rapid-fire requests or federation echoes.
  """
  def recent_notification_exists?(user_id, type, actor_id, target_id) do
    since = DateTime.utc_now() |> DateTime.add(-300, :second)

    query =
      Notification
      |> where(user_id: ^user_id, type: ^type, target_id: ^target_id)
      |> where([n], n.inserted_at >= ^since)

    query =
      if actor_id do
        where(query, actor_id: ^actor_id)
      else
        where(query, [n], is_nil(n.actor_id))
      end

    Repo.exists?(query)
  end

  def create_notification(attrs) do
    user_id = attrs[:user_id] || attrs["user_id"]
    actor_id = attrs[:actor_id] || attrs["actor_id"]

    # Skip notification if block exists between these users
    if actor_id && Inkwell.Social.is_blocked_between?(user_id, actor_id) do
      {:ok, :blocked_skipped}
    else
      result =
        %Notification{}
        |> Notification.changeset(attrs)
        |> Repo.insert()

      case result do
        {:ok, notification} ->
          maybe_send_push(notification, attrs)
          maybe_send_email_notification(notification, attrs)
          {:ok, notification}

        error ->
          error
      end
    end
  end

  defp maybe_send_push(notification, _attrs) do
    alias Inkwell.Push

    if Push.any_configured?() and Push.pushable_type?(notification.type) do
      user = Repo.get(Inkwell.Accounts.User, notification.user_id)

      push_disabled =
        case user do
          %{settings: %{"push_notifications_disabled" => true}} -> true
          _ -> false
        end

      unless push_disabled do
        actor_name = resolve_push_actor_name(notification)
        payload = Push.build_payload(notification, actor_name)
        if Push.configured?(), do: Push.deliver(notification.user_id, payload)
        Push.deliver_to_devices(notification.user_id, payload)
      end
    end
  rescue
    e ->
      require Logger
      Logger.warning("[Push] Failed to send push: #{inspect(e)}")
  end

  @emailable_types ~w(comment reply mention feedback_mention poll_mention circle_mention)a

  @doc """
  True when this person has already been told they were mentioned in this
  thing. Mentions are per-item, so re-saving an entry (the editor autosaves)
  must not notify or email again.
  """
  def already_notified_mention?(user_id, target_type, target_id) do
    Repo.exists?(
      from(n in Notification,
        where:
          n.user_id == ^user_id and n.type == :mention and
            n.target_type == ^target_type and n.target_id == ^target_id
      )
    )
  end

  # Hard cap on notification emails per person per hour. A dedup bug (or a
  # genuinely frantic thread) must never turn into an inbox flood; in-app
  # notifications still arrive normally.
  @max_notification_emails_per_hour 6

  defp email_flood?(user_id) do
    hour_ago = DateTime.add(DateTime.utc_now(), -1, :hour)

    count =
      Repo.aggregate(
        from(n in Notification,
          where: n.user_id == ^user_id and n.type in @emailable_types and n.inserted_at >= ^hour_ago
        ),
        :count,
        :id
      )

    if count > @max_notification_emails_per_hour do
      require Logger

      Logger.warning(
        "[EmailNotification] Skipping email for user #{user_id}: #{count} notification emails in the last hour"
      )

      true
    else
      false
    end
  end

  defp maybe_send_email_notification(notification, _attrs) do
    if notification.type in @emailable_types and not email_flood?(notification.user_id) do
      user = Repo.get(Inkwell.Accounts.User, notification.user_id)

      email_disabled =
        case user do
          %{settings: %{"email_notifications_disabled" => true}} -> true
          _ -> false
        end

      unless email_disabled or is_nil(user) or is_nil(user.email) do
        actor_name = resolve_push_actor_name(notification)
        actor_username = resolve_actor_username(notification)
        {entry_title, entry_url} = resolve_entry_info(notification)
        comment_id = get_in(notification.data || %{}, ["comment_id"]) ||
                     get_in(notification.data || %{}, [:comment_id])

        %{
          user_id: notification.user_id,
          actor_name: actor_name,
          actor_username: actor_username,
          type: to_string(notification.type),
          entry_title: entry_title,
          entry_url: entry_url,
          comment_id: if(comment_id, do: to_string(comment_id), else: nil)
        }
        |> Inkwell.Workers.EmailNotificationWorker.new()
        |> Oban.insert()
      end
    end
  rescue
    e ->
      require Logger
      Logger.warning("[EmailNotification] Failed to enqueue: #{inspect(e)}")
  end

  defp resolve_entry_info(notification) do
    frontend_url = Application.get_env(:inkwell, :frontend_url, "http://localhost:3000")

    # For non-entry mention types, build context-appropriate titles and URLs
    case notification.type do
      :feedback_mention ->
        {"a roadmap discussion", "#{frontend_url}/roadmap/#{notification.target_id}"}

      :poll_mention ->
        {"a poll comment", "#{frontend_url}/polls/#{notification.target_id}"}

      :circle_mention ->
        circle_slug = get_in(notification.data || %{}, ["circle_slug"])
        circle_name = get_in(notification.data || %{}, ["circle_name"]) || "a circle"
        url = if circle_slug, do: "#{frontend_url}/circles/#{circle_slug}", else: "#{frontend_url}/notifications"
        {circle_name, url}

      _ ->
        resolve_entry_info_for_entry(notification, frontend_url)
    end
  end

  defp resolve_entry_info_for_entry(notification, frontend_url) do
    case notification.target_id do
      nil ->
        {"an entry", "#{frontend_url}/notifications"}

      target_id ->
        case Repo.get(Inkwell.Journals.Entry, target_id) do
          nil ->
            # target_id might be a comment ID — check notification data for entry info
            entry_slug = get_in(notification.data || %{}, ["entry_slug"])
            entry_username = get_in(notification.data || %{}, ["entry_username"])

            if entry_slug && entry_username do
              {get_in(notification.data, ["entry_title"]) || "an entry",
               "#{frontend_url}/#{entry_username}/#{entry_slug}"}
            else
              {"an entry", "#{frontend_url}/notifications"}
            end

          entry ->
            username =
              case Repo.get(Inkwell.Accounts.User, entry.user_id) do
                nil -> "unknown"
                u -> u.username
              end

            title = Inkwell.Journals.mask_quote(entry, %{id: notification.user_id}).title
            {title || "an entry", "#{frontend_url}/#{username}/#{entry.slug}"}
        end
    end
  end

  # A notification just inserted still has the atom keys it was built with;
  # one read back from the database has string keys. Accept either, and
  # treat a blank value as missing.
  defp notification_data(notification, path) do
    Enum.reduce_while(path, notification.data, fn key, acc ->
      value =
        case acc do
          %{} -> Map.get(acc, key) || Map.get(acc, String.to_existing_atom(key))
          _ -> nil
        end

      if is_nil(value), do: {:halt, nil}, else: {:cont, value}
    end)
    |> case do
      "" -> nil
      value -> value
    end
  rescue
    ArgumentError -> nil
  end

  defp resolve_push_actor_name(notification) do
    cond do
      notification.actor_id == nil and is_map(notification.data) ->
        notification_data(notification, ["remote_actor", "display_name"]) ||
          notification_data(notification, ["remote_actor", "username"]) ||
          "Someone"

      notification.actor_id != nil ->
        case Repo.get(Inkwell.Accounts.User, notification.actor_id) do
          nil -> "Someone"
          user -> user.display_name || user.username || "Someone"
        end

      true ->
        "Someone"
    end
  end

  defp resolve_actor_username(notification) do
    cond do
      notification.actor_id == nil and is_map(notification.data) ->
        username = notification_data(notification, ["remote_actor", "username"])
        domain = notification_data(notification, ["remote_actor", "domain"])
        if username && domain, do: "#{username}@#{domain}", else: username

      notification.actor_id != nil ->
        case Repo.get(Inkwell.Accounts.User, notification.actor_id) do
          nil -> nil
          user -> user.username
        end

      true ->
        nil
    end
  end

  def mark_notifications_read(user_id, notification_ids) do
    Notification
    |> where([n], n.user_id == ^user_id and n.id in ^notification_ids)
    |> Repo.update_all(set: [read: true])
  end

  @doc """
  Mark every unread notification for a user as read, regardless of age.

  The controller's "mark all" path used to fetch `list_notifications(per_page: 200)`
  and mark those ids, which silently left anything older than the 200 newest
  unread forever. Combined with the frontend only sending the ids on the
  currently loaded page (20), a single old unread notification would pin the
  sidebar badge permanently with no way to clear it from the UI. This updates in
  place with no cap and no intermediate fetch.
  """
  def mark_all_notifications_read(user_id) do
    Notification
    |> where([n], n.user_id == ^user_id and n.read == false)
    |> Repo.update_all(set: [read: true])
  end

  @doc """
  Mark all follow_request notifications from a given actor as read.
  Called when accepting or rejecting a follow request so the notification
  doesn't reappear with action buttons after page refresh.
  """
  def mark_follow_request_notifications_read(user_id, actor_id) do
    Notification
    |> where([n], n.user_id == ^user_id and n.actor_id == ^actor_id and n.type == :follow_request)
    |> Repo.update_all(set: [read: true])
  end

  @doc """
  Mark `:report` notifications as read once the report they announced has been
  resolved.

  A single report fans out one notification per admin, so this is keyed on the
  report itself — (reporter, reported entry) — rather than on one recipient.
  Without this, handling a report in the admin queue leaves every admin with a
  permanently unread notification that only a manual "mark read" can clear.
  """
  def mark_report_notifications_read(reporter_id, entry_id)
      when not is_nil(reporter_id) and not is_nil(entry_id) do
    Notification
    |> where([n], n.type == :report and n.read == false)
    |> where([n], n.actor_id == ^reporter_id and n.target_id == ^entry_id)
    |> Repo.update_all(set: [read: true])
  end

  def mark_report_notifications_read(_, _), do: {0, nil}

  @doc """
  Mark every unread `:report` notification pointing at any of `entry_ids` as
  read. Used by bulk resolve paths (auto-moderation blocking an account
  resolves all of its pending reports at once).
  """
  def mark_report_notifications_read_for_entries([]), do: {0, nil}

  def mark_report_notifications_read_for_entries(entry_ids) when is_list(entry_ids) do
    Notification
    |> where([n], n.type == :report and n.read == false and n.target_id in ^entry_ids)
    |> Repo.update_all(set: [read: true])
  end

  @doc """
  Delete follow_request notifications for a specific user+actor pair.
  Called when a follow request is cancelled (unfollowed) so the notification
  disappears entirely instead of showing stale Accept/Decline buttons.
  """
  def delete_follow_request_notifications(user_id, actor_id) do
    Notification
    |> where([n], n.user_id == ^user_id and n.actor_id == ^actor_id and n.type == :follow_request)
    |> Repo.delete_all()
  end

  @doc """
  Remove one of a member's own notifications for good. Returns `:ok`, or
  `:not_found` when the id isn't theirs (or isn't an id).
  """
  def delete_notification(user_id, id) do
    with {:ok, uuid} <- Ecto.UUID.cast(id),
         {1, _} <-
           Notification
           |> where([n], n.user_id == ^user_id and n.id == ^uuid)
           |> Repo.delete_all() do
      :ok
    else
      _ -> :not_found
    end
  end

  def count_unread_notifications(user_id) do
    Notification
    |> where(user_id: ^user_id, read: false)
    |> Repo.aggregate(:count, :id)
  end

  @doc "Delete read notifications older than `days` days."
  def cleanup_read_notifications(days \\ 90) do
    cutoff = DateTime.add(DateTime.utc_now(), -days, :day)

    {count, _} =
      Notification
      |> where([n], n.read == true and n.inserted_at < ^cutoff)
      |> Repo.delete_all()

    {:ok, count}
  end

  # Account deletion

  def delete_account(%User{} = user) do
    # Cancel every billing relationship this user has — Square Plus, Square
    # Ink Donor, and both legacy Stripe subscriptions.
    #
    # This used to check only the two `stripe_*` fields, so a Square subscriber
    # who deleted their account kept getting charged forever with no account
    # left to cancel from. It also passed a subscription-id String into
    # Billing.cancel_subscription/1, which only accepts a %User{} — a
    # FunctionClauseError that made deletion impossible for legacy Stripe users.
    #
    # cancel_all_subscriptions/1 handles all four fields and never raises, so a
    # billing failure can't block a user from deleting their account. Failures
    # are logged and sent to Slack for manual cleanup in the Square dashboard.
    Inkwell.Billing.cancel_all_subscriptions(user)

    # Cancel writer plan subscriptions (both as writer and subscriber)
    Inkwell.WriterSubscriptions.cancel_all_for_writer(user.id)
    Inkwell.WriterSubscriptions.cancel_all_for_subscriber(user.id)

    # Ask Bluesky to end a linked account's sign-in (the row itself goes with
    # the cascade either way).
    if bluesky = Inkwell.Bluesky.get_for_user(user.id), do: Inkwell.Bluesky.unlink(bluesky)

    # Clean up Fly certificate for custom domain (if any) before DB cascade
    if domain = Inkwell.CustomDomains.get_domain_by_user(user.id) do
      if domain.status in ["active", "pending_cert"] do
        Inkwell.Workers.CustomDomainCertWorker.new(%{
          "action" => "delete",
          "hostname" => domain.domain
        })
        |> Oban.insert()
      end
    end

    # Tell the fediverse the account is gone (removes its posts there too).
    Inkwell.Federation.AccountDeletion.announce(user)

    # Remove from Meilisearch before DB cascade deletes the entries
    enqueue_search_delete_user(user.id)
    enqueue_search_delete_user_entries(user.id)

    # DB cascading foreign keys handle all associated data
    Repo.delete(user)
  end

  # Admin

  def is_admin?(%User{role: "admin"}), do: true
  def is_admin?(%User{} = user), do: is_env_admin?(user)
  def is_admin?(_), do: false

  @doc "List all admin users (both DB-role and env-var admins)."
  def list_admins do
    admin_usernames = Application.get_env(:inkwell, :admin_usernames, [])
    admin_emails = admin_emails()

    User
    |> where([u], u.role == "admin" or u.username in ^admin_usernames or fragment("lower(?)", u.email) in ^admin_emails)
    |> where([u], is_nil(u.blocked_at))
    |> Repo.all()
  end

  @doc """
  Check if user is an env-var admin (cannot be demoted via UI): named in
  `ADMIN_USERNAMES`, or signed in with an address in `ADMIN_EMAILS`. The
  email form lets a self-hosted operator be admin from their first sign-in;
  the address is proven by the magic link.
  """
  def is_env_admin?(%User{username: username, email: email}) do
    username in Application.get_env(:inkwell, :admin_usernames, []) or
      (is_binary(email) and String.downcase(email) in admin_emails())
  end
  def is_env_admin?(_), do: false

  defp admin_emails do
    Application.get_env(:inkwell, :admin_emails, []) |> Enum.map(&String.downcase/1)
  end

  @doc "List all users with pagination, search, and filters."
  def list_users(opts \\ []) do
    page = Keyword.get(opts, :page, 1)
    per_page = Keyword.get(opts, :per_page, 50)
    search = Keyword.get(opts, :search)
    filter = Keyword.get(opts, :filter)

    query =
      User
      |> order_by(desc: :inserted_at)

    query = if search && search != "" do
      term = "%#{search}%"
      where(query, [u], ilike(u.username, ^term) or ilike(u.email, ^term) or ilike(u.display_name, ^term))
    else
      query
    end

    query = case filter do
      "admin" -> where(query, [u], u.role == "admin")
      "plus" -> where_plus_now(query)
      "donor" -> where(query, [u], u.ink_donor_status == "active")
      "blocked" -> where(query, [u], not is_nil(u.blocked_at))
      "inactive" -> where(query, [u], u.id not in subquery(active_user_ids_subquery()))
      "active" -> where(query, [u], u.id in subquery(active_user_ids_subquery()))
      _ -> query
    end

    total = Repo.aggregate(query, :count, :id)

    users =
      query
      |> limit(^per_page)
      |> offset(^((page - 1) * per_page))
      |> Repo.all()

    # Tag env-var admins so the controller can mark them
    users = Enum.map(users, fn u ->
      Map.put(u, :is_env_admin, is_env_admin?(u))
    end)

    {users, total}
  end

  @doc "Get a single user by ID for admin view."
  def get_user_admin(id) do
    Repo.get(User, id)
  end

  @doc "Set user role (admin/user)."
  def set_role(%User{} = user, role) when role in ["admin", "user"] do
    user
    |> Ecto.Changeset.change(%{role: role})
    |> Repo.update()
  end

  @doc "Admin-rename a user. Uses username_changeset for full validation."
  def admin_rename_user(%User{} = user, new_username) do
    user
    |> User.username_changeset(%{username: new_username})
    |> Repo.update()
    |> case do
      {:ok, user} ->
        # Reindex search with new username
        if Code.ensure_loaded?(Inkwell.Search) and function_exported?(Inkwell.Search, :configured?, 0) and Inkwell.Search.configured?() do
          Inkwell.Workers.SearchIndexWorker.new(%{"action" => "index_user", "user_id" => user.id})
          |> Oban.insert()
        end
        {:ok, user}

      error ->
        error
    end
  end

  @doc "Block a user and revoke all their auth tokens."
  def block_user(%User{} = user) do
    user
    |> Ecto.Changeset.change(%{blocked_at: DateTime.utc_now()})
    |> Repo.update()
    |> case do
      {:ok, user} ->
        # Revoke all auth tokens and API keys to force sign out
        Inkwell.Auth.revoke_all_user_tokens(user.id)
        Inkwell.ApiKeys.revoke_all_user_keys(user.id)
        # Remove from search
        enqueue_search_delete_user(user.id)
        withdraw_pending_follow_requests(user.id)
        {:ok, user}
      error -> error
    end
  end

  # A suspended account's unanswered pen pal requests would otherwise sit in
  # every recipient's notifications with Accept/Decline buttons (2026-10-05:
  # a spam account sent eleven in six seconds).
  defp withdraw_pending_follow_requests(user_id) do
    Inkwell.Social.Relationship
    |> where([r], r.follower_id == ^user_id and r.status == :pending)
    |> Repo.delete_all()

    Notification
    |> where([n], n.actor_id == ^user_id and n.type == :follow_request)
    |> Repo.delete_all()
  end

  @doc "Unblock a user."
  def unblock_user(%User{} = user) do
    user
    |> Ecto.Changeset.change(%{blocked_at: nil})
    |> Repo.update()
  end

  # Accounts that have Plus right now: tier plus, minus anyone whose paid or
  # granted time has run out (the SQL twin of `User.plus_time_ran_out?/1`).
  def where_plus_now(query) do
    now = DateTime.utc_now()

    where(
      query,
      [u],
      u.subscription_tier == "plus" and
        not (u.subscription_status in ["canceled", "past_due"] and
               not is_nil(u.subscription_expires_at) and
               u.subscription_expires_at < ^now and is_nil(u.founding_member_number))
    )
  end

  @doc "Platform stats for admin dashboard."
  def platform_stats do
    week_ago = DateTime.add(DateTime.utc_now(), -7, :day)

    %{
      total_users: Repo.aggregate(User, :count, :id),
      plus_subscribers: Repo.aggregate(
        where_plus_now(User),
        :count, :id
      ),
      ink_donors: Repo.aggregate(
        from(u in User, where: u.ink_donor_status == "active"),
        :count, :id
      ),
      signups_this_week: Repo.aggregate(
        from(u in User, where: u.inserted_at >= ^week_ago),
        :count, :id
      ),
      total_entries: Repo.aggregate(
        from(e in Inkwell.Journals.Entry, where: e.status == :published),
        :count, :id
      ),
      total_comments: Repo.aggregate(Inkwell.Journals.Comment, :count, :id),
      blocked_users: Repo.aggregate(
        from(u in User, where: not is_nil(u.blocked_at)),
        :count, :id
      ),
      inactive_users: Repo.aggregate(
        from(u in User, where: u.id not in subquery(active_user_ids_subquery())),
        :count, :id
      )
    }
  end

  @doc """
  Recent Plus subscribers. Ordered so that active paying subscribers appear
  first, then canceled (granted/cancel-at-period-end), then everything else,
  with each group ordered by most recently updated.

  The obvious `order_by(desc: :updated_at)` puts whoever was most recently
  touched in the DB at the top, which is confusing — an admin rpc that sets
  a user to `canceled` would push that user above an active paying subscriber,
  making it look like the canceled user is "more Plus" than the active one.
  """
  def recent_plus_subscribers(limit \\ 10) do
    User
    |> where_plus_now()
    |> order_by([u],
      asc:
        fragment(
          "CASE WHEN ? = 'active' THEN 0 WHEN ? = 'canceled' THEN 1 ELSE 2 END",
          u.subscription_status,
          u.subscription_status
        ),
      desc: u.updated_at
    )
    |> limit(^limit)
    |> Repo.all()
  end

  @doc "Recent active Ink Donors (latest N)."
  def recent_ink_donors(limit \\ 10) do
    User
    |> where([u], u.ink_donor_status == "active")
    |> order_by(desc: :updated_at)
    |> limit(^limit)
    |> Repo.all()
  end

  @doc "Recent signups (latest N users)."
  def recent_signups(limit \\ 10) do
    User
    |> order_by(desc: :inserted_at)
    |> limit(^limit)
    |> Repo.all()
  end

  # ── Search indexing helpers ───────────────────────────────────────────

  defp tap_ok({:ok, record} = result, fun) do
    fun.(record)
    result
  end
  defp tap_ok(result, _fun), do: result

  defp enqueue_search_index_user(%User{} = user) do
    %{action: "index_user", user_id: user.id}
    |> Inkwell.Workers.SearchIndexWorker.new()
    |> Oban.insert()
  end

  defp enqueue_search_delete_user(user_id) do
    %{action: "delete_user", user_id: user_id}
    |> Inkwell.Workers.SearchIndexWorker.new()
    |> Oban.insert()
  end

  defp enqueue_search_delete_user_entries(user_id) do
    %{action: "delete_user_entries", user_id: user_id}
    |> Inkwell.Workers.SearchIndexWorker.new()
    |> Oban.insert()
  end

  defp enqueue_search_reindex_user_entries(user_id) do
    %{action: "reindex_user_entries", user_id: user_id}
    |> Inkwell.Workers.SearchIndexWorker.new()
    |> Oban.insert()
  end
end
