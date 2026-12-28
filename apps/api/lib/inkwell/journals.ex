defmodule Inkwell.Journals do
  import Ecto.Query
  alias Inkwell.Repo
  alias Inkwell.Journals.{Entry, EntryImage, EntryVersion, Comment, Series}

  @free_version_limit 25

  # Entries

  def get_entry!(id), do: Repo.get!(Entry, id)
  def get_entry(id), do: Repo.get(Entry, id)

  @doc "Load multiple entries by IDs with their users preloaded."
  def get_entries_by_ids(ids) when is_list(ids) do
    if ids == [] do
      []
    else
      Entry
      |> where([e], e.id in ^ids)
      |> preload(:user)
      |> Repo.all()
    end
  end

  def get_entry_by_slug(user_id, slug) do
    Entry
    |> where(user_id: ^user_id, slug: ^slug)
    |> Repo.one()
  end

  def list_entries(user_id, opts \\ []) do
    privacy = Keyword.get(opts, :privacy)
    page = Keyword.get(opts, :page, 1)
    per_page = Keyword.get(opts, :per_page, 20)
    tag = Keyword.get(opts, :tag)
    search = Keyword.get(opts, :search)
    category = Keyword.get(opts, :category)
    year = Keyword.get(opts, :year)
    sort = Keyword.get(opts, :sort, "newest")

    query =
      Entry
      |> where(user_id: ^user_id)
      |> where([e], e.status == :published)

    query =
      case sort do
        "oldest" -> order_by(query, asc: :published_at)
        _ -> order_by(query, desc: :published_at)
      end

    query =
      case privacy do
        list when is_list(list) -> where(query, [e], e.privacy in ^list)
        nil -> query
        p -> where(query, privacy: ^p)
      end

    query =
      case Keyword.fetch(opts, :viewer) do
        {:ok, viewer} -> visible_to(query, user_id, viewer)
        :error -> query
      end

    query = filter_kind(query, Keyword.get(opts, :kind))

    query = filter_tag(query, tag)
    query = if category, do: where(query, [e], e.category == ^category), else: query

    query =
      if search && search != "" do
        term = "%#{search}%"
        where(query, [e], ilike(e.title, ^term))
      else
        query
      end

    query = filter_date(query, year, Keyword.get(opts, :month))

    query
    |> limit(^per_page)
    |> offset(^((page - 1) * per_page))
    |> preload(:user_icon)
    |> Repo.all()
  end

  @doc "Count entries matching filters (for pagination total)."
  def count_entries_filtered(user_id, opts \\ []) do
    privacy = Keyword.get(opts, :privacy)
    tag = Keyword.get(opts, :tag)
    search = Keyword.get(opts, :search)
    category = Keyword.get(opts, :category)
    year = Keyword.get(opts, :year)

    query =
      Entry
      |> where(user_id: ^user_id)
      |> where([e], e.status == :published)

    query =
      case privacy do
        list when is_list(list) -> where(query, [e], e.privacy in ^list)
        nil -> query
        p -> where(query, privacy: ^p)
      end

    query =
      case Keyword.fetch(opts, :viewer) do
        {:ok, viewer} -> visible_to(query, user_id, viewer)
        :error -> query
      end

    query = filter_kind(query, Keyword.get(opts, :kind))

    query = filter_tag(query, tag)
    query = if category, do: where(query, [e], e.category == ^category), else: query

    query =
      if search && search != "" do
        term = "%#{search}%"
        where(query, [e], ilike(e.title, ^term))
      else
        query
      end

    query = filter_date(query, year, Keyword.get(opts, :month))

    Repo.aggregate(query, :count)
  end

  # A calendar year, or one month of it. Bad values are ignored, not errors.
  defp filter_date(query, nil, _month), do: query

  defp filter_date(query, year, month) do
    with {y, ""} <- Integer.parse(to_string(year)), true <- y in 1900..3000 do
      {from_d, to_d} =
        case month && Integer.parse(to_string(month)) do
          {m, ""} when m in 1..12 ->
            {Date.new!(y, m, 1), Date.new!(y, m, 1) |> Date.end_of_month() |> Date.add(1)}

          _ ->
            {Date.new!(y, 1, 1), Date.new!(y + 1, 1, 1)}
        end

      start_dt = DateTime.new!(from_d, ~T[00:00:00.000000], "Etc/UTC")
      end_dt = DateTime.new!(to_d, ~T[00:00:00.000000], "Etc/UTC")
      where(query, [e], e.published_at >= ^start_dt and e.published_at < ^end_dt)
    else
      _ -> query
    end
  end

  @doc """
  Limit an entries query to what `viewer` may see of `owner_id`'s journal:
  the SQL form of `viewable_by?/2`, for profile listings, their counts and
  the archive/tag/category lists (which used to count private entries too).
  `viewer` is a user or nil.
  """
  def visible_to(query, owner_id, viewer) do
    viewer_id = viewer && viewer.id

    cond do
      viewer_id != nil and viewer_id == owner_id ->
        query

      is_nil(viewer_id) ->
        where(query, [e], e.privacy == :public)

      true ->
        visible =
          [:public] ++
            if(Inkwell.Social.is_friend?(viewer_id, owner_id), do: [:friends_only], else: []) ++
            if(Inkwell.WriterSubscriptions.is_subscribed?(viewer_id, owner_id), do: [:paid], else: [])

        filter_ids =
          from(f in Inkwell.Social.FriendFilter,
            where: f.user_id == ^owner_id and type(^viewer_id, :binary_id) in f.member_ids,
            select: f.id
          )
          |> Repo.all()

        circle_ids = Inkwell.Circles.member_circle_ids(viewer_id)

        where(
          query,
          [e],
          e.privacy in ^visible or (e.privacy == :custom and e.custom_filter_id in ^filter_ids) or
            (e.privacy == :circle and e.circle_id in ^circle_ids)
        )
    end
  end

  # nil = every kind; "entry" = journal entries only; "sticky" = stickies only.
  defp filter_kind(query, kind) when kind in ["entry", "sticky"],
    do: where(query, [e], e.kind == ^kind)

  defp filter_kind(query, _), do: query

  # Tags keep the writer's spelling ("Inkwell", "MobileUX") but match without
  # regard to case, as on Mastodon. Until 2026-09-26 this was an exact match,
  # so /tag/inkwell found 3 of Stanton's 12 #Inkwell entries, and 15 tags
  # (#writing, #music, #fediverse…) were split in two. Both sides go through
  # Postgres lower() so non-English tags lowercase the same way.
  defp filter_tag(query, tag) when is_binary(tag) and tag != "" do
    where(query, [e], fragment("EXISTS (SELECT 1 FROM unnest(?) AS t WHERE lower(t) = lower(?))", e.tags, ^tag))
  end

  defp filter_tag(query, _), do: query

  # Viewers who turned Stickies off in settings.
  defp maybe_exclude_stickies(query, true), do: where(query, [e], e.kind != "sticky")
  defp maybe_exclude_stickies(query, _), do: query

  def list_public_entries(user_id, opts \\ []) do
    opts
    |> Keyword.put(:privacy, :public)
    |> then(&list_entries(user_id, &1))
  end

  def list_feed_entries(user_id, friend_ids, opts \\ []) do
    page = Keyword.get(opts, :page, 1)
    per_page = Keyword.get(opts, :per_page, 20)
    exclude_user_ids = Keyword.get(opts, :exclude_user_ids, [])

    # Get IDs of custom-privacy filters that include this user
    custom_filter_ids = get_filters_containing_user(user_id)

    subscribed_writer_ids = Keyword.get(opts, :subscribed_writer_ids, [])
    # Writers with a pending follow request from the viewer: public entries only.
    public_ids = Keyword.get(opts, :public_ids, [])
    # Everything posted to the viewer's circles, whoever wrote it (LJ's
    # friends page showed community posts the same way).
    circle_ids = Keyword.get(opts, :circle_ids, [])

    query =
      Entry
      |> where([e], e.status == :published)
      |> where([e], not is_nil(e.published_at))
      |> where([e],
          # Own entries (any privacy except drafts)
          e.user_id == ^user_id or
          # Friends' public/friends-only entries
          (e.user_id in ^friend_ids and e.privacy in [:public, :friends_only]) or
          # Public entries of writers the viewer has asked to follow
          (e.user_id in ^public_ids and e.privacy == :public) or
          # Custom-privacy entries where viewer is in the filter
          (e.privacy == :custom and e.custom_filter_id in ^custom_filter_ids) or
          # Paid entries from writers the viewer subscribes to
          (e.privacy == :paid and e.user_id in ^subscribed_writer_ids) or
          # Posts in the viewer's circles (public, or for circle members)
          (e.circle_id in ^circle_ids and e.privacy in [:public, :circle])
        )

    query =
      if exclude_user_ids != [] do
        where(query, [e], e.user_id not in ^exclude_user_ids)
      else
        query
      end

    category = Keyword.get(opts, :category, nil)
    query =
      if is_binary(category) && category != "" do
        where(query, [e], e.category == ^category)
      else
        query
      end

    query = maybe_exclude_stickies(query, Keyword.get(opts, :exclude_stickies, false))

    sort = Keyword.get(opts, :sort, "newest")
    query =
      if sort == "most_inked" do
        order_by(query, [e], desc: e.ink_count, desc: e.published_at)
      else
        order_by(query, desc: :published_at)
      end

    query
    |> limit(^per_page)
    |> offset(^Keyword.get(opts, :offset, (page - 1) * per_page))
    |> preload([:user, :user_icon])
    |> Repo.all()
  end

  defp get_filters_containing_user(user_id) do
    Inkwell.Social.FriendFilter
    |> where([f], ^user_id in f.member_ids)
    |> select([f], f.id)
    |> Repo.all()
  end

  def create_entry(attrs) do
    %Entry{}
    |> Entry.changeset(attrs)
    |> Repo.insert()
  end

  @doc """
  Returns true if the user posted an entry with identical body_html in the last 60 seconds.
  Used to prevent accidental double-submits and API spam.
  """
  def recent_duplicate?(user_id, body_html) when is_binary(body_html) and byte_size(body_html) > 0 do
    cutoff = DateTime.utc_now() |> DateTime.add(-60, :second)

    from(e in Entry,
      where: e.user_id == ^user_id and e.body_html == ^body_html and e.inserted_at > ^cutoff,
      limit: 1,
      select: e.id
    )
    |> Repo.exists?()
  end
  def recent_duplicate?(_user_id, _body_html), do: false

  @doc """
  Create a published entry without federation fan-out.
  Used by the data import worker to avoid flooding followers with old posts.
  """
  def create_entry_quiet(attrs) do
    %Entry{}
    |> Entry.changeset(attrs)
    |> Repo.insert()
  end

  def update_entry(%Entry{} = entry, attrs, opts \\ []) do
    # Snapshot the pre-edit state before overwriting (published entries only)
    if entry.status == :published && entry.body_html != nil do
      create_version(entry)

      # Enforce version limit for free-tier users
      subscription_tier = Keyword.get(opts, :subscription_tier, "free")
      if subscription_tier != "plus" do
        cleanup_excess_versions(entry.id, @free_version_limit)
      end
    end

    result =
      entry
      |> Entry.changeset(attrs)
      |> Repo.update()

    # Clear cached translations when content changes
    case result do
      {:ok, _} -> Inkwell.Translations.delete_translations_for("entry", entry.id)
      _ -> :ok
    end

    result
  end

  def delete_entry(%Entry{} = entry) do
    Inkwell.Translations.delete_translations_for("entry", entry.id)
    Repo.delete(entry)
  end

  # ── Drafts ─────────────────────────────────────────────────────────────────

  def create_draft(attrs) do
    %Entry{}
    |> Entry.draft_changeset(attrs)
    |> Repo.insert()
  end

  def update_draft(%Entry{status: :draft} = entry, attrs) do
    entry
    |> Entry.draft_changeset(attrs)
    |> Repo.update()
  end

  def publish_draft(%Entry{status: :draft} = entry, attrs) do
    result =
      entry
      |> Entry.publish_changeset(attrs)
      |> Repo.update()

    case result do
      {:ok, published} ->
        # Create version 1 — the first published snapshot
        create_version(published)
        result

      _ ->
        result
    end
  end

  def list_drafts(user_id, opts \\ []) do
    page = Keyword.get(opts, :page, 1)
    per_page = Keyword.get(opts, :per_page, 20)

    user_id
    |> drafts_query(opts)
    |> order_drafts(Keyword.get(opts, :sort, "updated"))
    |> limit(^per_page)
    |> offset(^((page - 1) * per_page))
    |> Repo.all()
  end

  @doc "How many drafts match `list_drafts/2`'s search (for paging)."
  def count_drafts_matching(user_id, opts \\ []) do
    user_id |> drafts_query(opts) |> Repo.aggregate(:count)
  end

  defp drafts_query(user_id, opts) do
    query = where(Entry, user_id: ^user_id, status: :draft)

    case opts |> Keyword.get(:q) |> to_string() |> String.trim() do
      q when byte_size(q) >= 2 ->
        pattern = "%" <> escape_like(q) <> "%"
        where(query, [e], ilike(e.title, ^pattern) or ilike(e.body_html, ^pattern))

      _ ->
        query
    end
  end

  defp order_drafts(query, "created"), do: order_by(query, [e], desc: e.inserted_at, desc: e.id)
  defp order_drafts(query, "title"),
    do: order_by(query, [e], asc: fragment("lower(coalesce(nullif(trim(?), ''), '~'))", e.title), desc: e.updated_at)
  defp order_drafts(query, _), do: order_by(query, [e], desc: e.updated_at, desc: e.id)

  defp escape_like(text), do: String.replace(text, ~r/([\\%_])/, "\\\\\\1")

  def count_drafts(user_id) do
    Entry
    |> where(user_id: ^user_id, status: :draft)
    |> Repo.aggregate(:count)
  end

  @doc """
  Drafts that count toward the free plan's limit. Scheduled posts don't (they
  are on their way out), and neither do imported posts, so bringing an archive
  over never stops someone starting a new page.
  """
  def count_drafts_toward_limit(user_id) do
    Entry
    |> where(user_id: ^user_id, status: :draft)
    |> where([e], is_nil(e.scheduled_at))
    |> where([e], is_nil(e.source) or e.source != "import")
    |> Repo.aggregate(:count)
  end

  def count_scheduled_drafts(user_id) do
    Entry
    |> where(user_id: ^user_id, status: :draft)
    |> where([e], not is_nil(e.scheduled_at))
    |> Repo.aggregate(:count)
  end

  def count_entries_using_filter(filter_id) do
    Entry
    |> where(custom_filter_id: ^filter_id)
    |> Repo.aggregate(:count)
  end

  # ── Post Manager (own entries with filters + bulk ops) ──────────────────────

  @doc "List all entries belonging to a user (drafts + published) with filters."
  def list_own_entries(user_id, opts \\ []) do
    page = Keyword.get(opts, :page, 1)
    per_page = Keyword.get(opts, :per_page, 20)
    sort = Keyword.get(opts, :sort, "newest")

    build_own_entries_query(user_id, opts)
    |> apply_own_entries_sort(sort)
    |> limit(^per_page)
    |> offset(^((page - 1) * per_page))
    |> preload(:series)
    |> Repo.all()
  end

  @select_all_limit 2000

  @doc """
  Every entry matching the Posts page filters, as `%{id, status, published_at}`,
  so "Select all" can act on more than one page. Capped at #{@select_all_limit}.
  """
  def list_own_entry_ids(user_id, opts \\ []) do
    build_own_entries_query(user_id, opts)
    |> apply_own_entries_sort(Keyword.get(opts, :sort, "newest"))
    |> limit(@select_all_limit)
    |> select([e], %{id: e.id, status: e.status, published_at: e.published_at})
    |> Repo.all()
  end

  @doc "The Posts page query (filters and order, no paging), for exports."
  def own_entries_query(user_id, opts \\ []) do
    build_own_entries_query(user_id, opts)
    |> apply_own_entries_sort(Keyword.get(opts, :sort, "newest"))
  end

  @doc "Count own entries matching filters (for pagination)."
  def count_own_entries(user_id, opts \\ []) do
    build_own_entries_query(user_id, opts)
    |> Repo.aggregate(:count)
  end

  defp build_own_entries_query(user_id, opts) do
    status = Keyword.get(opts, :status)
    privacy = Keyword.get(opts, :privacy)
    category = Keyword.get(opts, :category)
    series_id = Keyword.get(opts, :series_id)
    tag = Keyword.get(opts, :tag)
    search = Keyword.get(opts, :search)

    query = Entry |> where(user_id: ^user_id)

    query =
      case status do
        "draft" -> where(query, [e], e.status == :draft)
        "published" -> where(query, [e], e.status == :published)
        _ -> query
      end

    query = if privacy, do: where(query, [e], e.privacy == ^privacy), else: query
    query = if category, do: where(query, [e], e.category == ^category), else: query
    query = filter_tag(query, tag)

    query =
      case series_id do
        "none" -> where(query, [e], is_nil(e.series_id))
        sid when is_binary(sid) and sid != "" -> where(query, [e], e.series_id == ^sid)
        _ -> query
      end

    if search && search != "" do
      term = "%#{search}%"
      where(query, [e], ilike(e.title, ^term))
    else
      query
    end
  end

  # By the entry's own date (an imported post's original date, or when it was
  # published), falling back to when it was created for undated drafts.
  defp apply_own_entries_sort(query, "oldest"),
    do: order_by(query, [e], asc: fragment("coalesce(?, ?)", e.published_at, e.inserted_at), asc: e.id)
  defp apply_own_entries_sort(query, "most_inked"), do: order_by(query, [e], desc: e.ink_count, desc: e.inserted_at)
  defp apply_own_entries_sort(query, "alphabetical"), do: order_by(query, [e], asc_nulls_last: e.title, desc: e.inserted_at)
  defp apply_own_entries_sort(query, _newest),
    do: order_by(query, [e], desc: fragment("coalesce(?, ?)", e.published_at, e.inserted_at), desc: e.id)

  @doc "Bulk delete entries with ownership verification. Returns {:ok, count, entries_meta} or {:error, reason}."
  # `before_delete` gets the owned entries' metadata after the ownership check
  # and before they're deleted (to queue fediverse Deletes for their footnotes).
  def bulk_delete_entries(user_id, entry_ids, before_delete \\ fn _ -> :ok end) when is_list(entry_ids) do
    # Fetch entries that belong to this user
    # Ids that no longer exist (deleted in another tab) are skipped; any id
    # that belongs to someone else refuses the whole request.
    entries =
      Entry
      |> where([e], e.id in ^entry_ids)
      |> select([e], %{id: e.id, ap_id: e.ap_id, privacy: e.privacy, status: e.status, user_id: e.user_id})
      |> Repo.all()

    if Enum.any?(entries, &(&1.user_id != user_id)) do
      {:error, :unauthorized}
    else
      entry_ids = Enum.map(entries, & &1.id)

      before_delete.(entries)

      # Delete translations for each entry
      Enum.each(entries, fn e -> Inkwell.Translations.delete_translations_for("entry", e.id) end)

      {count, _} =
        Entry
        |> where([e], e.id in ^entry_ids and e.user_id == ^user_id)
        |> Repo.delete_all()

      {:ok, count, entries}
    end
  end

  @doc """
  Bulk update privacy on entries with ownership verification.

  A post in a circle is public or for circle members
  (`Entry.validate_circle_privacy/1`), so "pen pals" and "private" leave circle
  posts exactly as they were. Returns `{:ok, count, before, skipped_ids}`:
  `before` is what each changed entry was, `skipped_ids` the circle posts left
  alone.
  """
  def bulk_update_privacy(user_id, entry_ids, privacy) when is_list(entry_ids) do
    owned_count =
      Entry
      |> where([e], e.id in ^entry_ids and e.user_id == ^user_id)
      |> Repo.aggregate(:count)

    if owned_count != length(entry_ids) do
      {:error, :unauthorized}
    else
      # What each entry was before, so the caller can tell followers' servers
      # about entries that stopped (or started) being public.
      before =
        Entry
        |> where([e], e.id in ^entry_ids and e.user_id == ^user_id)
        |> select([e], %{id: e.id, user_id: e.user_id, ap_id: e.ap_id, privacy: e.privacy, status: e.status, published_at: e.published_at, circle_id: e.circle_id})
        |> Repo.all()

      {changing, skipped} = Enum.split_with(before, &(privacy == "public" or is_nil(&1.circle_id)))
      changing_ids = Enum.map(changing, & &1.id)

      {count, _} =
        Entry
        |> where([e], e.id in ^changing_ids and e.user_id == ^user_id)
        |> Repo.update_all(set: [privacy: String.to_existing_atom(privacy), custom_filter_id: nil])

      {:ok, count, changing, Enum.map(skipped, & &1.id)}
    end
  end

  @doc "Bulk set or clear the category (`nil` clears it)."
  def bulk_update_category(user_id, entry_ids, category) when is_list(entry_ids) do
    owned_count =
      Entry
      |> where([e], e.id in ^entry_ids and e.user_id == ^user_id)
      |> Repo.aggregate(:count)

    if owned_count != length(entry_ids) do
      {:error, :unauthorized}
    else
      {count, _} =
        Entry
        |> where([e], e.id in ^entry_ids and e.user_id == ^user_id)
        |> Repo.update_all(set: [category: category, updated_at: DateTime.utc_now()])

      {:ok, count}
    end
  end

  @doc "Bulk set or remove series assignment."
  def bulk_update_series(user_id, entry_ids, series_id) when is_list(entry_ids) do
    owned_count =
      Entry
      |> where([e], e.id in ^entry_ids and e.user_id == ^user_id)
      |> Repo.aggregate(:count)

    if owned_count != length(entry_ids) do
      {:error, :unauthorized}
    else
      # If setting a series, verify it belongs to the user
      if series_id do
        case Repo.get(Series, series_id) do
          %Series{user_id: ^user_id} ->
            # Each entry needs a position. Setting only series_id left
            # series_order nil, and the entry page's prev/next query then
            # raised on the nil comparison, so every entry added from the
            # Posts page returned a 500. Append after the existing entries,
            # oldest first.
            moving =
              Entry
              |> where([e], e.id in ^entry_ids and e.user_id == ^user_id)
              |> where([e], is_nil(e.series_id) or e.series_id != ^series_id)
              |> order_by([e], asc_nulls_last: e.published_at, asc: e.inserted_at)
              |> Repo.all()

            start = next_series_order(series_id)

            moving
            |> Enum.with_index(start)
            |> Enum.each(fn {entry, order} ->
              Entry
              |> where([e], e.id == ^entry.id)
              |> Repo.update_all(set: [series_id: series_id, series_order: order])
            end)

            {:ok, length(moving)}

          _ ->
            {:error, :unauthorized}
        end
      else
        {count, _} =
          Entry
          |> where([e], e.id in ^entry_ids and e.user_id == ^user_id)
          |> Repo.update_all(set: [series_id: nil, series_order: nil])

        {:ok, count}
      end
    end
  end

  @doc "Bulk add tags to entries."
  def bulk_add_tags(user_id, entry_ids, new_tags) when is_list(entry_ids) and is_list(new_tags) do
    new_tags = Entry.clean_tags(new_tags)

    owned_count =
      Entry
      |> where([e], e.id in ^entry_ids and e.user_id == ^user_id)
      |> Repo.aggregate(:count)

    if owned_count != length(entry_ids) do
      {:error, :unauthorized}
    else
      # Append, dropping any tag the entry already has in another spelling
      # (tags match without regard to case). Keeps the existing order.
      {count, _} =
        Entry
        |> where([e], e.id in ^entry_ids and e.user_id == ^user_id)
        |> Repo.update_all(set: [tags: dynamic([e], fragment("""
          (SELECT coalesce(array_agg(t ORDER BY ord), '{}') FROM (
            SELECT DISTINCT ON (lower(t)) t, ord
            FROM unnest(? || ?) WITH ORDINALITY AS u(t, ord)
            ORDER BY lower(t), ord
          ) s)
          """, e.tags, ^new_tags))])

      {:ok, count}
    end
  end

  @doc "Bulk remove tags from entries."
  def bulk_remove_tags(user_id, entry_ids, tags_to_remove) when is_list(entry_ids) and is_list(tags_to_remove) do
    tags_to_remove = Entry.clean_tags(tags_to_remove)

    owned_count =
      Entry
      |> where([e], e.id in ^entry_ids and e.user_id == ^user_id)
      |> Repo.aggregate(:count)

    if owned_count != length(entry_ids) do
      {:error, :unauthorized}
    else
      # Remove specified tags from the array, in any spelling
      {count, _} =
        Entry
        |> where([e], e.id in ^entry_ids and e.user_id == ^user_id)
        |> Repo.update_all(set: [tags: dynamic([e], fragment("(SELECT coalesce(array_agg(t ORDER BY ord), '{}') FROM unnest(?) WITH ORDINALITY AS u(t, ord) WHERE lower(t) != ALL(SELECT lower(x) FROM unnest(?::text[]) AS x))", e.tags, ^tags_to_remove))])

      {:ok, count}
    end
  end

  @doc "Bulk publish drafts. Returns {:ok, published_entries} or {:error, reason}."
  def bulk_publish_drafts(user_id, entry_ids) when is_list(entry_ids) do
    drafts =
      Entry
      |> where([e], e.id in ^entry_ids and e.user_id == ^user_id and e.status == :draft)
      |> Repo.all()

    if length(drafts) != length(entry_ids) do
      {:error, :not_all_drafts}
    else
      results =
        Enum.map(drafts, fn draft ->
          attrs = %{
            "privacy" => Atom.to_string(draft.privacy || :public)
          }

          publish_draft(draft, attrs)
        end)

      published = Enum.filter(results, &match?({:ok, _}, &1)) |> Enum.map(fn {:ok, e} -> e end)
      {:ok, published}
    end
  end

  # ── Series ───────────────────────────────────────────────────────────────────

  def list_series(user_id) do
    Series
    |> where(user_id: ^user_id)
    |> order_by(desc: :updated_at)
    |> Repo.all()
    |> Enum.map(fn series ->
      entry_count =
        Entry
        |> where(series_id: ^series.id, status: :published)
        |> Repo.aggregate(:count)

      Map.put(series, :entry_count, entry_count)
    end)
  end

  def get_series!(id), do: Repo.get!(Series, id)

  def get_series(id), do: Repo.get(Series, id)

  def get_series_by_slug(user_id, slug) do
    Series
    |> where(user_id: ^user_id, slug: ^slug)
    |> Repo.one()
  end

  def create_series(attrs) do
    %Series{}
    |> Series.changeset(attrs)
    |> Repo.insert()
  end

  def update_series(%Series{} = series, attrs) do
    series
    |> Series.changeset(attrs)
    |> Repo.update()
  end

  def delete_series(%Series{} = series) do
    Repo.delete(series)
  end

  def count_series(user_id) do
    Series
    |> where(user_id: ^user_id)
    |> Repo.aggregate(:count)
  end

  @doc "The published entries in a series that `viewer` (a user or nil) may read, in series order."
  def list_series_entries(series_id, viewer \\ nil) do
    query =
      Entry
      |> where(series_id: ^series_id, status: :published)
      |> where([e], not is_nil(e.published_at))
      |> order_by(:series_order)
      |> preload([:user, :user_icon])

    query |> Repo.all() |> Enum.filter(&viewable_by?(&1, viewer))
  end

  @doc "Reorder entries within a series. entry_ids is the desired order."
  def reorder_series_entries(series_id, entry_ids) when is_list(entry_ids) do
    multi =
      entry_ids
      |> Enum.with_index(1)
      |> Enum.reduce(Ecto.Multi.new(), fn {entry_id, position}, multi ->
        Ecto.Multi.update_all(
          multi,
          {:reorder, entry_id},
          from(e in Entry, where: e.id == ^entry_id and e.series_id == ^series_id),
          set: [series_order: position]
        )
      end)

    case Repo.transaction(multi) do
      {:ok, _} -> :ok
      {:error, _, reason, _} -> {:error, reason}
    end
  end

  @doc """
  Whether `viewer` (a user or nil) may see `entry`: the same rules as the
  entry page. Published only (authors see their own drafts), then privacy:
  public; private = author; friends_only = author or someone they follow
  accepted; custom = author or a member of the chosen list; paid = author or a
  subscriber; circle = author or a member of the entry's circle. Never across
  a block.
  """
  def viewable_by?(%Entry{} = entry, viewer) do
    viewer_id = viewer && viewer.id
    author? = viewer_id != nil and viewer_id == entry.user_id

    cond do
      author? -> true
      entry.status != :published -> false
      viewer_id && Inkwell.Social.is_blocked_between?(viewer_id, entry.user_id) -> false
      entry.privacy == :public -> true
      is_nil(viewer_id) -> false
      entry.privacy == :friends_only -> Inkwell.Social.is_friend?(viewer_id, entry.user_id)
      entry.privacy == :custom -> in_custom_filter?(entry, viewer_id)
      entry.privacy == :paid -> Inkwell.WriterSubscriptions.is_subscribed?(viewer_id, entry.user_id)
      entry.privacy == :circle -> entry.circle_id != nil and Inkwell.Circles.is_member?(entry.circle_id, viewer_id)
      true -> false
    end
  end

  @doc """
  `entry` as `viewer` (a user or nil) may see it, given the post it quotes. If
  they can't read the quoted post (its writer hid it, moderation did, or there
  is a block), `quoted_entry` is nil and so is the title: a quote reprint's
  title is "RE: " and the original's title. Use it wherever readers are given
  an entry's title or its quote; pass nil for things everyone gets (RSS, the
  fediverse). Not for the writer's own editor, where saving would then wipe
  the title.
  """
  def mask_quote(%Entry{quoted_entry_id: id} = entry, viewer) when not is_nil(id) do
    entry = Repo.preload(entry, quoted_entry: :user)

    if entry.quoted_entry && viewable_by?(entry.quoted_entry, viewer) do
      entry
    else
      %{entry | quoted_entry: nil, title: if(String.starts_with?(entry.title || "", "RE: "), do: nil, else: entry.title)}
    end
  end

  def mask_quote(entry, _viewer), do: entry

  defp in_custom_filter?(%Entry{custom_filter_id: nil}, _viewer_id), do: false

  defp in_custom_filter?(%Entry{custom_filter_id: filter_id}, viewer_id) do
    case Repo.get(Inkwell.Social.FriendFilter, filter_id) do
      %{member_ids: ids} when is_list(ids) -> viewer_id in ids
      _ -> false
    end
  end

  @doc """
  The writer's previous and next journal entries by date, among those the
  viewer can read, for reading back through an archive one entry at a time.
  Returns `%{older: %{title, slug, published_at} | nil, newer: … | nil}`.
  """
  def adjacent_entries(%Entry{kind: "entry", published_at: %DateTime{} = at} = entry, viewer) do
    base =
      Entry
      |> where(user_id: ^entry.user_id)
      |> where([e], e.status == :published and e.kind == "entry" and e.id != ^entry.id and not is_nil(e.slug))
      |> visible_to(entry.user_id, viewer)
      |> select([e], struct(e, [:id, :title, :slug, :published_at, :quoted_entry_id]))
      |> limit(1)

    link = fn query ->
      with %Entry{} = e <- Repo.one(query), do: e |> mask_quote(viewer) |> Map.take([:title, :slug, :published_at])
    end

    %{
      older: base |> where([e], e.published_at < ^at) |> order_by(desc: :published_at) |> link.(),
      newer: base |> where([e], e.published_at > ^at) |> order_by(asc: :published_at) |> link.()
    }
  end

  def adjacent_entries(_entry, _viewer), do: %{older: nil, newer: nil}

  @doc "Get series navigation data (prev/next) for an entry in a series."
  def get_series_navigation(entry, viewer \\ nil)
  def get_series_navigation(%Entry{series_id: nil}, _viewer), do: nil

  def get_series_navigation(%Entry{series_id: series_id, series_order: order} = entry, viewer) do
    series = Repo.get(Series, series_id)
    if series == nil, do: throw(:no_series)

    # Only public entries appear as prev/next: this is shown to every reader,
    # and it used to reveal the titles of private and pen-pals-only entries.
    neighbours =
      Entry
      |> where([e], e.series_id == ^series_id and e.status == :published and e.privacy == :public)
      |> limit(1)
      |> preload(:user)

    # Count published entries in this series
    entry_count =
      Entry
      |> where(series_id: ^series_id, status: :published)
      |> Repo.aggregate(:count)

    # An entry without a position (older bulk moves) has no neighbours; the
    # nil comparison used to raise and 500 the whole entry page.
    {prev_entry, next_entry} =
      if is_nil(order) do
        {nil, nil}
      else
        {
          neighbours |> where([e], e.series_order < ^order) |> order_by(desc: :series_order) |> Repo.one(),
          neighbours |> where([e], e.series_order > ^order) |> order_by(:series_order) |> Repo.one()
        }
      end

    %{
      id: series.id,
      title: series.title,
      slug: series.slug,
      status: series.status,
      entry_count: entry_count,
      username: entry.user |> Map.get(:username, nil),
      prev_entry:
        if(prev_entry,
          do: %{slug: prev_entry.slug, title: mask_quote(prev_entry, viewer).title},
          else: nil
        ),
      next_entry:
        if(next_entry,
          do: %{slug: next_entry.slug, title: mask_quote(next_entry, viewer).title},
          else: nil
        )
    }
  catch
    :no_series -> nil
  end

  @doc "Batch-load series info for a list of entry IDs. Returns %{entry_id => series_info}."
  def get_series_for_entries(entry_ids) when is_list(entry_ids) do
    if entry_ids == [] do
      %{}
    else
      Entry
      |> where([e], e.id in ^entry_ids and not is_nil(e.series_id))
      |> join(:inner, [e], s in Series, on: e.series_id == s.id)
      |> join(:inner, [e, s], u in Inkwell.Accounts.User, on: s.user_id == u.id)
      |> select([e, s, u], {e.id, %{id: s.id, title: s.title, slug: s.slug, username: u.username, series_order: e.series_order}})
      |> Repo.all()
      |> Map.new()
    end
  end

  @doc """
  Series anyone can read, matched by title or description, for Explore search.
  Only series with at least one public published entry, by writers Explore
  shows (`hidden_from_discovery_user_ids/0`) and not in `:exclude_user_ids`
  (the viewer's blocks). Most recently added to first. Returns
  `{series, writer, public_entry_count}` tuples.
  """
  def search_series(query, opts \\ []) do
    q = query |> to_string() |> String.trim()
    exclude = Keyword.get(opts, :exclude_user_ids, [])
    limit = Keyword.get(opts, :limit, 10)

    if String.length(q) < 2 do
      []
    else
      pattern = "%" <> escape_like(q) <> "%"

      public_entries =
        from(e in Entry,
          where: e.status == :published and e.privacy == :public and not is_nil(e.series_id),
          group_by: e.series_id,
          select: %{series_id: e.series_id, count: count(e.id), latest: max(e.published_at)}
        )

      from(s in Series,
        join: c in subquery(public_entries),
        on: c.series_id == s.id,
        join: u in assoc(s, :user),
        where: ilike(s.title, ^pattern) or ilike(s.description, ^pattern),
        where: s.user_id not in subquery(hidden_from_discovery_user_ids()),
        where: s.user_id not in ^exclude,
        order_by: [desc: c.latest],
        limit: ^limit,
        select: {s, u, c.count}
      )
      |> Repo.all()
    end
  end

  @doc """
  Tags on public published entries that contain `query` (a leading `#` is
  ignored), for Explore search: exact match first, then tags starting with
  it, then the most used. Writers Explore hides are left out, and so are
  writers in `:exclude_user_ids`. Returns `%{tag, slug, entries}`: `tag` is the
  most common spelling, `slug` the lowercase form the tag page uses.
  """
  def search_tags(query, opts \\ []) do
    q = query |> to_string() |> String.trim() |> String.trim_leading("#") |> String.trim()
    exclude = Keyword.get(opts, :exclude_user_ids, [])
    limit = Keyword.get(opts, :limit, 8)

    if String.length(q) < 2 do
      []
    else
      key = String.downcase(q)

      from(e in Entry,
        cross_join: t in fragment("unnest(?)", e.tags),
        where: e.status == :published and e.privacy == :public,
        where: e.user_id not in subquery(hidden_from_discovery_user_ids()),
        where: e.user_id not in ^exclude,
        where: fragment("lower(?) LIKE ?", t, ^("%" <> escape_like(key) <> "%")),
        group_by: fragment("lower(?)", t),
        select: {fragment("lower(?)", t), fragment("array_agg(?)", t), count(e.id, :distinct)}
      )
      |> Repo.all()
      |> Enum.map(fn {slug, spellings, count} ->
        {shown, _} = spellings |> Enum.frequencies() |> Enum.max_by(fn {sp, n} -> {n, sp} end)
        %{tag: shown, slug: slug, entries: count}
      end)
      |> Enum.sort_by(fn %{slug: slug, entries: n} ->
        {if(slug == key, do: 0, else: if(String.starts_with?(slug, key), do: 1, else: 2)), -n, slug}
      end)
      |> Enum.take(limit)
    end
  end

  @doc "Auto-assign the next series_order for an entry being added to a series."
  def next_series_order(series_id) do
    max_order =
      Entry
      |> where(series_id: ^series_id)
      |> where([e], e.status == :published)
      |> where([e], not is_nil(e.series_order))
      |> Repo.aggregate(:max, :series_order)

    (max_order || 0) + 1
  end

  # ── Entry Versions ────────────────────────────────────────────────────────

  @doc "Snapshot the current state of an entry as a new version."
  def create_version(%Entry{} = entry) do
    next_num = next_version_number(entry.id)

    %EntryVersion{}
    |> EntryVersion.changeset(%{
      entry_id: entry.id,
      user_id: entry.user_id,
      version_number: next_num,
      title: entry.title,
      body_html: entry.body_html,
      body_raw: entry.body_raw,
      word_count: entry.word_count || 0,
      excerpt: entry.excerpt,
      mood: entry.mood,
      tags: entry.tags || [],
      category: if(entry.category, do: Atom.to_string(entry.category), else: nil),
      cover_image_id: entry.cover_image_id
    })
    |> Repo.insert()
  end

  defp next_version_number(entry_id) do
    max =
      EntryVersion
      |> where(entry_id: ^entry_id)
      |> Repo.aggregate(:max, :version_number)

    (max || 0) + 1
  end

  def list_versions(entry_id, opts \\ []) do
    page = Keyword.get(opts, :page, 1)
    per_page = Keyword.get(opts, :per_page, 50)

    EntryVersion
    |> where(entry_id: ^entry_id)
    |> order_by(desc: :version_number)
    |> limit(^per_page)
    |> offset(^((page - 1) * per_page))
    |> Repo.all()
  end

  def get_version!(id), do: Repo.get!(EntryVersion, id)

  def get_version(id), do: Repo.get(EntryVersion, id)

  def count_versions(entry_id) do
    EntryVersion
    |> where(entry_id: ^entry_id)
    |> Repo.aggregate(:count)
  end

  @doc "Delete oldest versions for an entry, keeping only `max` most recent."
  def cleanup_excess_versions(entry_id, max) do
    # Get IDs of versions to keep (most recent `max`)
    keep_ids =
      EntryVersion
      |> where(entry_id: ^entry_id)
      |> order_by(desc: :version_number)
      |> limit(^max)
      |> select([v], v.id)
      |> Repo.all()

    if keep_ids == [] do
      {:ok, 0}
    else
      {count, _} =
        EntryVersion
        |> where(entry_id: ^entry_id)
        |> where([v], v.id not in ^keep_ids)
        |> Repo.delete_all()

      {:ok, count}
    end
  end

  # ── Public queries ─────────────────────────────────────────────────────────

  @doc """
  Users kept out of Explore and trending: suspended accounts and accounts
  limited by moderation (see Inkwell.Moderation.AutoModeration).
  """
  def hidden_from_discovery_user_ids do
    from(u in Inkwell.Accounts.User,
      where: not is_nil(u.blocked_at) or u.moderation_state == "limited",
      select: u.id
    )
  end

  @doc """
  Writers kept off the homepage showcase and out of search engines:

    * accounts under 30 days old that link to outside sites and have never
      commented, inked, stamped or followed anyone. That is the shape of every
      SEO spam account we've had, and it doesn't depend on anyone else having
      read them yet — new writers who don't post outside links show up
      straight away;
    * accounts the spam checker has limited, however old. Until 2026-09-26 the
      first rule was the only one, so a spam account only had to wait 30 days:
      @rothomobani (eight Dutch SEO posts, limited since its first week) was
      back in Google by September. A limit lifts on its own once the account
      scores clean and engages with people (`AutoModeration.evaluate/2`).
  """
  @new_account_hold_days 30

  def showcase_excluded_user_ids(user_id \\ nil) do
    new_link_posters = new_link_poster_user_ids(@new_account_hold_days, user_id)

    from(u in Inkwell.Accounts.User,
      where: u.moderation_state == "limited" or u.id in subquery(new_link_posters),
      select: u.id
    )
  end

  @doc """
  Writers whose posts wait before appearing in Explore: accounts under 30 days
  old that link to outside sites and have never commented, inked, stamped or
  had a follow accepted (the new-account half of `showcase_excluded_user_ids/0`).
  Nothing is hidden from their journal or their followers, they see their own
  posts in Explore, and nobody has to review it: the wait ends as soon as they
  interact with anyone, once they've written on 3 different days (spam
  accounts post once; @juliomartinez wrote 46 entries in his first month
  without inking anyone), or after 30 days.

  Added 2026-09-29 with a one-week wait instead of another phrase list. Every
  round of new spam wording ("management software", "gratis offerte",
  "sliding gates") only taught the next accounts what not to say, while the
  accounts themselves kept the same shape: sign up, post an ad with a link
  within minutes, never read anyone. In October 2026 they arrived faster
  (57 signups in a week, most of them ads) and the ones the spam checker
  missed showed up in Explore on day 7, where members found and reported
  them; so the wait became 30 days (Stanton: most of these accounts post once
  and never come back, and a real writer proves it by joining in). Spam-limited
  and suspended accounts are handled separately by
  `hidden_from_discovery_user_ids/0`.
  """
  def explore_held_back_user_ids do
    from(u in subquery(new_link_poster_user_ids(@new_account_hold_days)),
      where:
        fragment(
          "(SELECT count(DISTINCT date(e.published_at)) FROM entries e WHERE e.user_id = ? AND e.status = 'published') < 3",
          u.id
        ),
      select: u.id
    )
  end

  # Accounts younger than `days` that have never commented, inked, stamped or
  # had a follow accepted, and either have a published post linking outside
  # Inkwell or have written nothing but link out from their profile.
  @outside_link_pattern "href=\"https?://(?!(www\\.)?inkwell\\.social)"
  @outside_url_pattern "https?://(?!(www\\.)?inkwell\\.social)"
  # `offset: 0` on the link check matters: without it Postgres may answer it by
  # running the pattern over every published entry on the site (~65 ms) instead
  # of only these accounts' entries (< 10 ms). It did that on every profile,
  # entry and home page, and used up the database's CPU allowance on 2026-12-28.
  # `only_user_id` narrows the check to one account.
  defp new_link_poster_user_ids(days, only_user_id \\ nil) do
    cutoff = DateTime.utc_now() |> DateTime.add(-days, :day)

    from(u in Inkwell.Accounts.User,
      as: :u,
      where:
        u.inserted_at > ^cutoff and is_nil(u.vouched_at) and
          (exists(
             from(e in Entry,
               where: e.user_id == parent_as(:u).id and e.status == :published,
               where: fragment("? ~* ?", e.body_html, ^@outside_link_pattern),
               offset: 0
             )
           ) or
             # A profile that is only an ad: a link out in the bio, social
             # links or page, and nothing written (Oct 2026: cleaners, visa
             # agents, medical suppliers who never post).
             (not exists(
                from(e in Entry, where: e.user_id == parent_as(:u).id and e.status == :published)
              ) and
                (fragment("coalesce(?, '') ~* ?", u.bio, ^@outside_url_pattern) or
                   fragment("coalesce(?, '') ~* ?", u.bio_html, ^@outside_url_pattern) or
                   fragment("coalesce(?::text, '') ~* ?", u.social_links, ^@outside_url_pattern) or
                   fragment("coalesce(?::text, '') ~* ?", u.profile_home, ^@outside_url_pattern)))) and
          not exists(from(i in Inkwell.Inks.Ink, where: i.user_id == parent_as(:u).id)) and
          not exists(from(s in Inkwell.Stamps.Stamp, where: s.user_id == parent_as(:u).id)) and
          not exists(from(c in Comment, where: c.user_id == parent_as(:u).id)) and
          # Accepted follows only: an unanswered request is one click, and a
          # spam account sprayed them at a dozen members to get out of this.
          not exists(
            from(r in Inkwell.Social.Relationship,
              where: r.follower_id == parent_as(:u).id and r.status == :accepted
            )
          ),
      select: u.id
    )
    |> then(fn query ->
      if only_user_id, do: where(query, [u], u.id == ^only_user_id), else: query
    end)
  end

  @doc """
  True while a writer matches `showcase_excluded_user_ids/0` (new, links out,
  never interacted; or limited by the spam checker). Their pages carry
  `noindex` and stay out of the sitemap, so a link-spam account gets nothing
  from search engines. The new-account part lifts once they interact with
  anyone or pass 30 days; a limit lifts only when the spam checker lifts it.
  """
  def held_back_from_search?(user_id) do
    from(u in Inkwell.Accounts.User,
      where: u.id == ^user_id and u.id in subquery(showcase_excluded_user_ids(user_id))
    )
    |> Repo.exists?()
  end

  def list_public_explore_entries(opts \\ []) do
    page = Keyword.get(opts, :page, 1)
    per_page = Keyword.get(opts, :per_page, 20)
    tag = Keyword.get(opts, :tag)
    category = Keyword.get(opts, :category)
    include_sensitive = Keyword.get(opts, :include_sensitive, false)
    exclude_user_ids = Keyword.get(opts, :exclude_user_ids, [])
    sort = Keyword.get(opts, :sort, "newest")

    query =
      from(e in Entry, as: :entry)
      |> where([e], e.privacy in [:public, :paid])
      |> where([e], e.status == :published)
      |> where([e], not is_nil(e.published_at))
      |> where([e], e.user_id not in subquery(hidden_from_discovery_user_ids()))
      |> hold_back_new_link_posters(Keyword.get(opts, :viewer_id))

    query =
      case sort do
        "most_inked" -> order_by(query, [e], [desc: e.ink_count, desc: e.published_at])
        "waiting" -> waiting_for_reply(query)
        _ -> order_by(query, desc: :published_at)
      end

    # Filter out sensitive entries unless the viewer has opted in
    query =
      if include_sensitive do
        query
      else
        where(query, [e], e.sensitive == false and e.admin_sensitive == false)
      end

    query = filter_tag(query, tag)
    query = if category, do: where(query, [e], e.category == ^category), else: query
    query = filter_writing_prompt(query, Keyword.get(opts, :prompt))
    query = maybe_exclude_stickies(query, Keyword.get(opts, :exclude_stickies, false))

    query =
      if Keyword.get(opts, :showcase, false),
        do: where(query, [e], e.user_id not in subquery(showcase_excluded_user_ids())),
        else: query

    query =
      if exclude_user_ids != [] do
        where(query, [e], e.user_id not in ^exclude_user_ids)
      else
        query
      end

    query
    |> limit(^per_page)
    |> offset(^Keyword.get(opts, :offset, (page - 1) * per_page))
    |> preload([:user, :user_icon])
    |> Repo.all()
  end

  # Entries written from one writing prompt (`entries.writing_prompt`).
  defp filter_writing_prompt(query, prompt) when is_binary(prompt) and prompt != "",
    do: where(query, [e], e.writing_prompt == ^prompt)

  defp filter_writing_prompt(query, _), do: query

  @doc """
  How many public entries were written from a writing prompt, counted the
  way Explore lists them (`prompt:` on `list_public_explore_entries/1`), so
  the number on a prompt and the list behind it agree. Content-warned
  entries are left out, as they are for signed-out readers.
  """
  def count_writing_prompt_entries(prompt, opts \\ []) when is_binary(prompt) do
    exclude_user_ids = Keyword.get(opts, :exclude_user_ids, [])

    from(e in Entry, as: :entry)
    |> where([e], e.privacy in [:public, :paid])
    |> where([e], e.status == :published and not is_nil(e.published_at))
    |> where([e], e.writing_prompt == ^prompt)
    |> where([e], e.sensitive == false and e.admin_sensitive == false)
    |> where([e], e.user_id not in subquery(hidden_from_discovery_user_ids()))
    |> hold_back_new_link_posters(Keyword.get(opts, :viewer_id))
    |> then(fn q ->
      if exclude_user_ids == [], do: q, else: where(q, [e], e.user_id not in ^exclude_user_ids)
    end)
    |> select([e], count(e.id))
    |> Repo.one()
  end

  # New accounts that post outside links wait (up to 30 days) before Explore shows
  # them (`explore_held_back_user_ids/0`). A writer always sees their own
  # posts, so a real newcomer never wonders where theirs went.
  @doc false
  def hold_back_new_link_posters(query, viewer_id \\ nil)

  def hold_back_new_link_posters(query, nil),
    do: where(query, [e], e.user_id not in subquery(explore_held_back_user_ids()))

  def hold_back_new_link_posters(query, viewer_id),
    do:
      where(
        query,
        [e],
        e.user_id == ^viewer_id or e.user_id not in subquery(explore_held_back_user_ids())
      )

  @waiting_days 14

  @doc "How far back Explore's \"Waiting for a reply\" looks, in days."
  def waiting_days, do: @waiting_days

  # Explore's "Waiting for a reply": entries from the last two weeks that
  # nobody but the writer has written back to (stamps and inks don't count;
  # they aren't a reply). A writer's first entry comes first, then the ones
  # that have waited longest. Imported posts, quote reprints, stickies and
  # very short posts are left out, and so are new accounts that link out and
  # have never talked to anyone (the homepage showcase rule), so this doesn't
  # become a way for link spam to ask for attention.
  defp waiting_for_reply(query) do
    now = DateTime.utc_now()
    since = DateTime.add(now, -@waiting_days, :day)

    query
    |> where([e], e.published_at >= ^since and e.published_at <= ^now)
    |> where([e], e.kind == "entry" and is_nil(e.imported_from))
    |> where([e], is_nil(e.quoted_entry_id) and is_nil(e.quoted_remote_entry_id))
    |> where([e], coalesce(e.word_count, 0) >= 30)
    |> where([e], e.user_id not in subquery(showcase_excluded_user_ids()))
    |> where(
      [e],
      not exists(
        from(c in Comment,
          where:
            c.entry_id == parent_as(:entry).id and
              (not is_nil(c.remote_author) or c.user_id != parent_as(:entry).user_id)
        )
      )
    )
    |> order_by([e], [
      desc:
        fragment(
          "NOT EXISTS (SELECT 1 FROM entries p WHERE p.user_id = ? AND p.status = 'published' AND p.kind = 'entry' AND p.imported_from IS NULL AND p.published_at < ?)",
          e.user_id,
          e.published_at
        ),
      asc: e.published_at
    ])
  end

  @doc """
  Of `entry_ids`, the ones that are their writer's first entry (not counting
  stickies or imported posts) and were published in the last 30 days, as a
  MapSet. Feed and Explore mark these "First entry" so the writer gets a
  hello.
  """
  def recent_first_entry_ids([]), do: MapSet.new()

  def recent_first_entry_ids(entry_ids) when is_list(entry_ids) do
    since = DateTime.add(DateTime.utc_now(), -30, :day)

    from(e in Entry,
      as: :entry,
      where:
        e.id in ^entry_ids and e.kind == "entry" and e.status == :published and
          is_nil(e.imported_from) and e.published_at >= ^since,
      where:
        not exists(
          from(p in Entry,
            where:
              p.user_id == parent_as(:entry).user_id and p.status == :published and
                p.kind == "entry" and is_nil(p.imported_from) and
                p.published_at < parent_as(:entry).published_at
          )
        ),
      select: e.id
    )
    |> Repo.all()
    |> MapSet.new()
  end

  # ── New writers' first entries ─────────────────────────────────────────────

  @newcomer_days 7
  @newcomer_account_days 60

  @doc """
  First entries from new writers, newest first: shown in everyone's Feed for a
  week ("New to Inkwell") and the subject of opt-in first-entry notices
  (`Inkwell.FirstEntryNotices`). Asked for by @stoicalgeezer (2026-10-29): a
  newcomer's post reached nobody's Feed, because nobody followed them yet, and
  Explore's "Waiting for a reply" was used by three people in two weeks.

  Only a public, non-imported entry (not a sticky or a quote reprint) that is
  the writer's first, published in the last 7 days, by an account under 60
  days old that isn't suspended or held back from the homepage
  (`showcase_excluded_user_ids/0`: spam-limited accounts and new accounts
  that post outside links without talking to anyone). Checked against
  production before shipping: in the two weeks to 2026-10-29 that rule kept
  every ad out and let all 14 real newcomers through.

  Options: `:exclude_user_ids`, `:exclude_circle_ids` (posts the viewer
  already sees through a circle), `:offset`, `:limit`.
  """
  def list_newcomer_first_entries(opts \\ []) do
    exclude_users = Keyword.get(opts, :exclude_user_ids, [])
    exclude_circles = Keyword.get(opts, :exclude_circle_ids, [])

    newcomer_first_entries_query()
    |> where([e], e.user_id not in ^exclude_users)
    |> where([e], is_nil(e.circle_id) or e.circle_id not in ^exclude_circles)
    |> order_by([e], desc: e.published_at)
    |> offset(^Keyword.get(opts, :offset, 0))
    |> limit(^Keyword.get(opts, :limit, 20))
    |> preload([:user, :user_icon])
    |> Repo.all()
  end

  @doc "True when `entry_id` currently qualifies for `list_newcomer_first_entries/1`."
  def newcomer_first_entry?(entry_id) do
    newcomer_first_entries_query() |> where([e], e.id == ^entry_id) |> Repo.exists?()
  end

  @doc """
  True when `entry_id` is a first entry by a writer who doesn't look like spam,
  whatever the account's age: what earns the Slack note. Same rule as the
  Feed's "New to Inkwell" otherwise.
  """
  def real_first_entry?(entry_id) do
    now = DateTime.utc_now()

    real_first_entries_query(DateTime.add(now, -@newcomer_days, :day), now)
    |> where([e], e.id == ^entry_id)
    |> Repo.exists?()
  end

  @doc """
  First entries from the last `days` days by writers who don't look like spam,
  newest first, for Admin → Users. Options: `:exclude_user_ids`, `:limit`.
  """
  def list_recent_real_first_entries(days, opts \\ []) do
    now = DateTime.utc_now()
    exclude_users = Keyword.get(opts, :exclude_user_ids, [])

    real_first_entries_query(DateTime.add(now, -days, :day), now)
    |> where([e], e.user_id not in ^exclude_users)
    |> order_by([e], desc: e.published_at)
    |> limit(^Keyword.get(opts, :limit, 50))
    |> preload(:user)
    |> Repo.all()
  end

  defp newcomer_first_entries_query do
    now = DateTime.utc_now()
    joined_after = DateTime.add(now, -@newcomer_account_days, :day)

    real_first_entries_query(DateTime.add(now, -@newcomer_days, :day), now)
    |> where([e, u], u.inserted_at >= ^joined_after)
  end

  defp real_first_entries_query(since, now) do
    from(e in Entry,
      as: :entry,
      join: u in assoc(e, :user),
      where: e.status == :published and e.privacy == :public and e.kind == "entry",
      where: is_nil(e.imported_from) and coalesce(e.source, "") != "import",
      where: is_nil(e.quoted_entry_id) and is_nil(e.quoted_remote_entry_id),
      where: e.published_at >= ^since and e.published_at <= ^now,
      where: is_nil(u.blocked_at),
      where: e.user_id not in subquery(showcase_excluded_user_ids()),
      where:
        not exists(
          from(p in Entry,
            where:
              p.user_id == parent_as(:entry).user_id and p.id != parent_as(:entry).id and
                p.status == :published and p.kind == "entry" and is_nil(p.imported_from) and
                p.published_at <= parent_as(:entry).published_at
          )
        )
    )
  end

  @doc """
  True when `entry` is its writer's first published entry (stickies and
  imported posts don't count).
  """
  def first_entry?(%Entry{kind: "entry", status: :published, imported_from: nil} = entry) do
    not Repo.exists?(
      from(p in Entry,
        where:
          p.user_id == ^entry.user_id and p.id != ^entry.id and p.status == :published and
            p.kind == "entry" and is_nil(p.imported_from) and
            p.published_at <= ^entry.published_at
      )
    )
  end

  def first_entry?(_), do: false

  def list_all_entries(opts \\ []) do
    page = Keyword.get(opts, :page, 1)
    per_page = Keyword.get(opts, :per_page, 50)
    search = Keyword.get(opts, :search)
    filter = Keyword.get(opts, :filter)

    base =
      Entry
      |> where([e], e.status == :published)

    base = if search && search != "" do
      term = "%#{search}%"
      base
      |> join(:inner, [e], u in assoc(e, :user), as: :search_user)
      |> where([e, search_user: u], ilike(e.title, ^term) or ilike(u.username, ^term) or ilike(u.display_name, ^term))
    else
      base
    end

    base = case filter do
      "sensitive" -> base |> where([e], e.sensitive == true or e.admin_sensitive == true)
      "public" -> base |> where([e], e.privacy == :public)
      "private" -> base |> where([e], e.privacy == :private)
      "friends_only" -> base |> where([e], e.privacy == :friends_only)
      _ -> base
    end

    total = base |> select([e], count(e.id)) |> Repo.one()

    entries =
      base
      |> order_by([e], desc: e.inserted_at)
      |> limit(^per_page)
      |> offset(^((page - 1) * per_page))
      |> preload([:user])
      |> Repo.all()

    {entries, total}
  end

  @doc "Published journal entries (stickies not included), for the profile's entry count."
  def count_entries(user_id, viewer \\ :all) do
    Entry
    |> where(user_id: ^user_id)
    |> where([e], e.status == :published and e.kind == "entry")
    |> maybe_visible_to(user_id, viewer)
    |> Repo.aggregate(:count)
  end

  defp maybe_visible_to(query, _owner_id, :all), do: query
  defp maybe_visible_to(query, owner_id, viewer), do: visible_to(query, owner_id, viewer)

  @doc "Entries per month, newest first: `[%{year: 2004, month: 12, count: 9}]`."
  def list_entry_months(user_id, viewer \\ :all) do
    Entry
    |> where(user_id: ^user_id)
    |> where([e], e.status == :published and e.kind == "entry" and not is_nil(e.published_at))
    |> maybe_visible_to(user_id, viewer)
    |> group_by([e], [fragment("EXTRACT(YEAR FROM ?)", e.published_at), fragment("EXTRACT(MONTH FROM ?)", e.published_at)])
    |> select([e], {fragment("EXTRACT(YEAR FROM ?)::integer", e.published_at), fragment("EXTRACT(MONTH FROM ?)::integer", e.published_at), count(e.id)})
    |> Repo.all()
    |> Enum.map(fn {y, m, n} -> %{year: y, month: m, count: n} end)
    |> Enum.sort_by(&{-&1.year, -&1.month})
  end

  def count_public_entries(user_id) do
    Entry
    |> where(user_id: ^user_id)
    |> where([e], e.status == :published and e.privacy == :public)
    |> Repo.aggregate(:count)
  end

  @doc "List distinct years that a user has published entries, newest first."
  def list_entry_years(user_id, viewer \\ :all) do
    Entry
    |> where(user_id: ^user_id)
    |> where([e], e.status == :published and e.kind == "entry" and not is_nil(e.published_at))
    |> maybe_visible_to(user_id, viewer)
    |> select([e], fragment("DISTINCT EXTRACT(YEAR FROM ?)::integer", e.published_at))
    |> order_by([e], fragment("1 DESC"))
    |> Repo.all()
  end

  @doc "List all tags used by a user's published entries with frequency counts."
  def list_entry_tags(user_id, viewer \\ :all) do
    Entry
    |> where(user_id: ^user_id)
    |> where([e], e.status == :published and e.kind == "entry")
    |> maybe_visible_to(user_id, viewer)
    |> where([e], fragment("array_length(?, 1) > 0", e.tags))
    |> select([e], e.tags)
    |> Repo.all()
    |> List.flatten()
    |> count_tags()
    |> Enum.sort_by(fn {_tag, count} -> -count end)
  end

  @doc """
  Popular tags for the cover of Explore: tags on public Inkwell entries from
  the last `days` days, ranked by how many different writers used them, then
  by how many entries, so one writer repeating a tag can't top the list.
  Leaves out suspended and spam-limited writers and content-warned posts.
  Tags are counted case-insensitively (as tag pages match them); each is
  returned in its most common spelling. A quiet month with
  fewer than `limit` tags widens to 90 days.
  """
  def list_popular_tags(limit \\ 12, days \\ 30) do
    since = DateTime.add(DateTime.utc_now(), -days, :day)

    ranked =
      Entry
      |> where([e], e.status == :published and e.privacy == :public)
      |> where([e], e.published_at >= ^since)
      |> where([e], e.sensitive == false and e.admin_sensitive == false)
      |> where([e], e.user_id not in subquery(hidden_from_discovery_user_ids()))
      |> where([e], fragment("array_length(?, 1) > 0", e.tags))
      |> select([e], {e.user_id, e.tags})
      |> Repo.all()
      |> Enum.flat_map(fn {user_id, tags} ->
        tags
        |> Enum.map(&String.trim/1)
        |> Enum.reject(&(&1 == ""))
        |> Enum.uniq_by(&String.downcase/1)
        |> Enum.map(&{&1, user_id})
      end)
      |> Enum.group_by(fn {tag, _} -> String.downcase(tag) end)
      |> Enum.map(fn {_key, uses} ->
        spelling =
          uses
          |> Enum.frequencies_by(fn {tag, _} -> tag end)
          |> Enum.max_by(fn {tag, count} -> {count, tag} end)
          |> elem(0)

        %{
          tag: spelling,
          writers: uses |> Enum.map(&elem(&1, 1)) |> Enum.uniq() |> length(),
          entries: length(uses)
        }
      end)
      |> Enum.sort_by(&{-&1.writers, -&1.entries, &1.tag})
      |> Enum.take(limit)

    if length(ranked) < limit and days < 90, do: list_popular_tags(limit, 90), else: ranked
  end

  @doc """
  Counts tags with "Inkwell" and "inkwell" as one tag (they match the same
  entries), shown in its most common spelling. Returns `[{tag, count}]`.
  """
  def count_tags(tags) do
    tags
    |> Enum.group_by(&String.downcase/1)
    |> Enum.map(fn {_key, spellings} ->
      {shown, _} =
        spellings
        |> Enum.frequencies()
        |> Enum.max_by(fn {spelling, n} -> {n, spelling} end)

      {shown, length(spellings)}
    end)
  end

  @doc "List all categories used by a user's published entries with counts."
  def list_entry_categories(user_id, viewer \\ :all) do
    Entry
    |> where(user_id: ^user_id)
    |> where([e], e.status == :published and e.kind == "entry" and not is_nil(e.category))
    |> maybe_visible_to(user_id, viewer)
    |> group_by([e], e.category)
    |> select([e], {e.category, count(e.id)})
    |> order_by([e], fragment("2 DESC"))
    |> Repo.all()
    |> Enum.map(fn {cat, count} -> %{category: cat, count: count} end)
  end

  # ── Content Moderation ───────────────────────────────────────────────────

  @doc "Admin-mark an entry as sensitive (independent of author's own flag)."
  def mark_entry_sensitive(entry_id) do
    get_entry!(entry_id)
    |> Ecto.Changeset.change(admin_sensitive: true)
    |> Repo.update()
  end

  @doc "Remove admin-sensitive flag from an entry."
  def unmark_entry_sensitive(entry_id) do
    get_entry!(entry_id)
    |> Ecto.Changeset.change(admin_sensitive: false)
    |> Repo.update()
  end

  # ── Entry Images ─────────────────────────────────────────────────────────

  @doc "Return the total stored byte_size for all entry images belonging to a user."
  def get_total_image_storage(user_id) do
    EntryImage
    |> where(user_id: ^user_id)
    |> Repo.aggregate(:sum, :byte_size)
    |> Kernel.||(0)
  end

  # Saving images goes through Inkwell.Images.store/3 or Images.insert/1,
  # which check the file's real format.

  def get_entry_image(id) do
    Repo.get(EntryImage, id)
  end

  @doc """
  Delete entry_images older than `age_hours` that are not referenced in any
  entry's body_html. Images are referenced via `/api/images/:id` URLs.
  """
  def cleanup_orphaned_images(age_hours \\ 24) do
    cutoff = DateTime.add(DateTime.utc_now(), -age_hours, :hour)

    # Get all image IDs referenced in any entry body_html
    entry_referenced =
      Entry
      |> where([e], not is_nil(e.body_html))
      |> select([e], e.body_html)
      |> Repo.all()
      |> Enum.flat_map(&extract_image_ids/1)
      |> MapSet.new()

    # Also protect cover images referenced by entries
    cover_image_referenced =
      Entry
      |> where([e], not is_nil(e.cover_image_id))
      |> select([e], e.cover_image_id)
      |> Repo.all()
      |> MapSet.new()

    # Also protect cover images referenced by series
    series_cover_referenced =
      Series
      |> where([s], not is_nil(s.cover_image_id))
      |> select([s], s.cover_image_id)
      |> Repo.all()
      |> MapSet.new()

    # Also protect images attached to feedback posts
    feedback_referenced =
      Inkwell.Feedback.FeedbackPost
      |> where([p], not is_nil(p.attachment_ids))
      |> select([p], p.attachment_ids)
      |> Repo.all()
      |> Enum.flat_map(fn ids -> ids || [] end)
      |> MapSet.new()

    # Also protect images embedded in user bios
    bio_referenced =
      Inkwell.Accounts.User
      |> where([u], not is_nil(u.bio_html))
      |> select([u], u.bio_html)
      |> Repo.all()
      |> Enum.flat_map(&extract_image_ids/1)
      |> MapSet.new()

    # Also protect images embedded in letters (direct messages)
    letter_referenced =
      Inkwell.Letters.DirectMessage
      |> where([m], not is_nil(m.body_html))
      |> select([m], m.body_html)
      |> Repo.all()
      |> Enum.flat_map(&extract_image_ids/1)
      |> MapSet.new()

    # And photos on profile pages (Inkwell.ProfileHome photo blocks)
    home_referenced =
      Inkwell.Accounts.User
      |> where([u], not is_nil(u.profile_home))
      |> select([u], u.profile_home)
      |> Repo.all()
      |> Enum.flat_map(&Inkwell.ProfileHome.image_ids/1)
      |> MapSet.new()
      # Writers' own stickers, placed or still in their library
      |> MapSet.union(MapSet.new(Inkwell.Stickers.all_image_ids()))
      # …and pictures given away as stickers to pen pals
      |> MapSet.union(MapSet.new(Inkwell.StickerGifts.all_image_ids()))

    referenced_ids =
      entry_referenced
      |> MapSet.union(home_referenced)
      |> MapSet.union(cover_image_referenced)
      |> MapSet.union(series_cover_referenced)
      |> MapSet.union(feedback_referenced)
      |> MapSet.union(bio_referenced)
      |> MapSet.union(letter_referenced)

    # Get candidate orphan images (older than cutoff)
    candidates =
      EntryImage
      |> where([i], i.inserted_at < ^cutoff)
      |> select([i], i.id)
      |> Repo.all()

    orphan_ids = Enum.reject(candidates, &MapSet.member?(referenced_ids, &1))

    if orphan_ids == [] do
      {:ok, 0}
    else
      {count, _} =
        EntryImage
        |> where([i], i.id in ^orphan_ids)
        |> Repo.delete_all()

      {:ok, count}
    end
  end

  defp extract_image_ids(html) when is_binary(html) do
    Regex.scan(~r"/api/images/([0-9a-f-]{36})", html)
    |> Enum.map(fn [_, id] -> id end)
  end

  defp extract_image_ids(_), do: []

  @doc "Scheduled drafts whose time has come, oldest first."
  def list_due_scheduled_entries(now \\ DateTime.utc_now(), limit \\ 50) do
    Entry
    |> where([e], e.status == :draft and not is_nil(e.scheduled_at) and e.scheduled_at <= ^now)
    |> order_by([e], asc: e.scheduled_at)
    |> limit(^limit)
    |> Repo.all()
  end

  @doc "Takes a draft off its schedule, leaving it as a plain draft."
  def unschedule_entry(%Entry{} = entry) do
    entry
    |> Ecto.Changeset.change(scheduled_at: nil, scheduled_options: %{})
    |> Repo.update()
  end

  @doc "Delete draft entries not updated in `days` days."
  @doc """
  Clears drafts with nothing in them (no title, no words, no pictures or
  embeds) that haven't been touched for `days` days. Drafts with anything in
  them are kept for as long as the writer wants them; until 2026-10-11 every
  draft untouched for a year was deleted without warning.
  """
  def cleanup_abandoned_drafts(days \\ 30) do
    cutoff = DateTime.add(DateTime.utc_now(), -days, :day)

    {count, _} =
      Entry
      |> where([e], e.status == :draft and e.updated_at < ^cutoff and is_nil(e.scheduled_at))
      |> where([e], is_nil(e.cover_image_id) and fragment("coalesce(trim(?), '') = ''", e.title))
      |> where(
        [e],
        fragment(
          "coalesce(?, '') !~* '<(img|iframe|video|audio|hr)|data-(photo-gallery|circle-embed|link-embed)'",
          e.body_html
        )
      )
      |> where(
        [e],
        fragment(
          "regexp_replace(coalesce(?, ''), '<[^>]*>|&nbsp;|&#160;|\\s', '', 'g') = ''",
          e.body_html
        )
      )
      |> Repo.delete_all()

    {:ok, count}
  end

  # Comments

  def list_comments(entry_id) do
    Comment
    |> where(entry_id: ^entry_id)
    # Hide comments from suspended accounts (federated comments have no user_id)
    |> join(:left, [c], u in assoc(c, :user))
    |> where([c, u], is_nil(c.user_id) or is_nil(u.blocked_at))
    |> order_by(:inserted_at)
    |> preload([:user, :user_icon])
    |> Repo.all()
  end

  def create_comment(attrs) do
    attrs = compute_and_enforce_depth(attrs)

    %Comment{}
    |> Comment.changeset(attrs)
    |> Repo.insert()
    |> case do
      {:ok, comment} -> {:ok, Repo.preload(comment, [:user])}
      error -> error
    end
  end

  @max_comment_depth 3

  defp compute_and_enforce_depth(attrs) do
    parent_id = attrs["parent_comment_id"] || attrs[:parent_comment_id]

    case parent_id do
      nil ->
        Map.put(attrs, "depth", 0)

      parent_id ->
        case Repo.get(Comment, parent_id) do
          nil ->
            attrs
            |> Map.put("depth", 0)
            |> Map.delete("parent_comment_id")
            |> Map.delete(:parent_comment_id)

          parent ->
            if parent.depth >= @max_comment_depth do
              # Re-parent to the depth-1 ancestor to keep max 2 levels
              attrs
              |> Map.put("depth", @max_comment_depth)
              |> Map.put("parent_comment_id", parent.parent_comment_id || parent_id)
            else
              attrs
              |> Map.put("depth", parent.depth + 1)
              |> Map.put("parent_comment_id", parent_id)
            end
        end
    end
  end

  @comment_edit_window_hours 24

  @doc "Update a comment's body. Only allowed within 24 hours of creation."
  def update_comment(%Comment{} = comment, attrs) do
    deadline = DateTime.add(comment.inserted_at, @comment_edit_window_hours * 3600, :second)

    if DateTime.compare(DateTime.utc_now(), deadline) == :gt do
      {:error, :edit_window_expired}
    else
      result =
        comment
        |> Comment.edit_changeset(attrs)
        |> Repo.update()
        |> case do
          {:ok, comment} -> {:ok, Repo.preload(comment, [:user])}
          error -> error
        end

      case result do
        {:ok, _} -> Inkwell.Translations.delete_translations_for("comment", comment.id)
        _ -> :ok
      end

      result
    end
  end

  def delete_comment(%Comment{} = comment) do
    Inkwell.Translations.delete_translations_for("comment", comment.id)
    Repo.delete(comment)
  end

  def count_comments(entry_id) do
    Comment
    |> where(entry_id: ^entry_id)
    |> Repo.aggregate(:count)
  end

  @doc "Batch-count comments for a list of entry IDs. Returns %{entry_id => count}."
  def count_comments_for_entries(entry_ids) when is_list(entry_ids) do
    if entry_ids == [] do
      %{}
    else
      Comment
      |> where([c], c.entry_id in ^entry_ids)
      |> group_by([c], c.entry_id)
      |> select([c], {c.entry_id, count(c.id)})
      |> Repo.all()
      |> Map.new()
    end
  end

  @doc "Batch-count comments for a list of remote entry IDs. Returns %{remote_entry_id => count}."
  def count_comments_for_remote_entries(remote_entry_ids) when is_list(remote_entry_ids) do
    if remote_entry_ids == [] do
      %{}
    else
      Comment
      |> where([c], c.remote_entry_id in ^remote_entry_ids)
      |> group_by([c], c.remote_entry_id)
      |> select([c], {c.remote_entry_id, count(c.id)})
      |> Repo.all()
      |> Map.new()
    end
  end
end
