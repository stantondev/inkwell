defmodule Inkwell.CallingCard do
  @moduledoc """
  The calling card: what opens when a reader rests the pointer on a writer's
  name (roadmap No. 116, "Hover cards", from @tim).

  Deliberately much smaller than the profile endpoint, which counts and lists
  everything a whole page needs. No follower or entry counts: the card's
  middle is the writer's latest entry, which is something to read and still
  says something about a writer with no bio.

  `for_viewer/2` returns `:error` when there is nobody to show: suspended
  accounts, the relay account, and blocks in either direction (without saying
  which).

  `for_fediverse/2` is the same card for someone on Mastodon or another
  fediverse server, by handle. It only knows accounts Inkwell has already met
  (`remote_actors`): resting the pointer on a name never waits for another
  server. An account we last read over a day ago is read again in the
  background, for the next time.
  """

  import Ecto.Query

  alias Inkwell.{Avatars, Journals, Letters, Repo, SelfHosted, Social}
  alias Inkwell.Accounts.User
  alias Inkwell.Federation.{Followers, RemoteActorSchema, RemoteAuthors, RemoteEntry}
  alias Inkwell.Journals.Entry
  alias Inkwell.Social.{Relationship, TopFriend}

  @bio_chars 220

  def for_viewer(%User{} = user, viewer) do
    if hidden?(user, viewer) do
      :error
    else
      relationship = relationship(user, viewer)

      {:ok,
       %{
         username: user.username,
         display_name: user.display_name,
         pronouns: user.pronouns,
         status: plain(user.profile_status, 140),
         bio: bio(user),
         joined_at: user.inserted_at,
         avatar_url: Avatars.avatar_url(user),
         avatar_frame: user.avatar_frame,
         avatar_animation: user.avatar_animation,
         subscription_tier: SelfHosted.effective_tier(user),
         # The card wears the writer's own page theme (web: lib/calling-card.ts).
         profile_theme: user.profile_theme,
         profile_font: user.profile_font,
         profile_background_color: user.profile_background_color,
         profile_accent_color: user.profile_accent_color,
         profile_foreground_color: user.profile_foreground_color,
         latest_entry: latest_entry(user, viewer),
         relationship: relationship,
         letter_access: letter_access(viewer, user),
         in_common: in_common(user, viewer, relationship)
       }}
    end
  end

  @doc "The card for a fediverse account, by its \"user@server\" handle."
  def for_fediverse(handle, viewer) do
    with [username, domain] when username != "" and domain != "" <-
           handle |> String.trim() |> String.trim_leading("@") |> String.split("@"),
         %RemoteActorSchema{} = actor <- find_actor(username, domain),
         false <- Letters.actor_blocked?(viewer && viewer.id, actor) do
      RemoteAuthors.refresh_if_old(actor)
      {follow, follows_you} = fediverse_relationship(actor, viewer)

      {:ok,
       %{
         remote_actor_id: actor.id,
         username: actor.username,
         domain: actor.domain,
         display_name: actor.display_name |> repair() |> without_emoji_codes() |> plain(80) || actor.username,
         bio: actor.raw_data |> summary() |> html_text() |> without_emoji_codes() |> plain(@bio_chars),
         avatar_url: web_url(actor.avatar_url),
         profile_url: actor |> Inkwell.Federation.RemoteMentions.profile_url() |> web_url(),
         joined_at: joined_at(actor.raw_data),
         bot: Followers.bot?(actor),
         latest_entry: latest_remote_entry(actor),
         relationship: follow,
         follows_you: follows_you,
         letter_access: if(viewer && Letters.remote_connected?(viewer.id, actor.id), do: "letter")
       }}
    else
      _ -> :error
    end
  end

  defp find_actor(username, domain) do
    Repo.one(
      from a in RemoteActorSchema,
        where: a.domain == ^String.downcase(domain),
        where: fragment("lower(?)", a.username) == ^String.downcase(username),
        order_by: [desc: a.updated_at],
        limit: 1
    )
  end

  defp fediverse_relationship(_actor, nil), do: {nil, false}

  defp fediverse_relationship(actor, viewer) do
    rows =
      Repo.all(
        from r in Relationship,
          where: r.remote_actor_id == ^actor.id,
          where: r.follower_id == ^viewer.id or r.following_id == ^viewer.id,
          select: {r.follower_id, r.status}
      )

    follow =
      Enum.find_value(rows, fn
        {id, :accepted} when id == viewer.id -> "following"
        {id, :pending} when id == viewer.id -> "requested"
        _ -> nil
      end)

    {follow, Enum.any?(rows, fn {id, status} -> id != viewer.id and status == :accepted end)}
  end

  # The newest of their posts Inkwell has (only public ones are ever kept).
  # Posts fetched just so a member could answer a mention are left out, as on
  # Explore.
  defp latest_remote_entry(actor) do
    Repo.one(
      from e in RemoteEntry,
        where: e.remote_actor_id == ^actor.id and e.published_at <= ^DateTime.utc_now(),
        where: is_nil(e.source) or e.source != "mention",
        order_by: [desc: e.published_at],
        limit: 1
    )
    |> case do
      nil -> nil
      entry -> %{id: entry.id, title: remote_title(entry), published_at: entry.published_at}
    end
  end

  defp remote_title(entry) do
    cond do
      title = plain(entry.title, 120) -> title
      entry.sensitive -> plain(entry.content_warning, 90) || "Content warning"
      true -> entry.body_html |> html_text() |> plain(90) || "A post without words"
    end
  end

  defp summary(%{"summary" => html}) when is_binary(html), do: repair(html)
  defp summary(_), do: nil

  defp joined_at(%{"published" => at}) when is_binary(at) do
    case DateTime.from_iso8601(at) do
      {:ok, dt, _} -> dt
      _ -> nil
    end
  end

  defp joined_at(_), do: nil

  # These come from other servers and become links and pictures.
  defp web_url("https://" <> _ = url), do: url
  defp web_url(_), do: nil

  # Accounts read before March 2026 were saved with their UTF-8 taken for
  # Latin-1 ("Ã©" for "é"). Real text never survives the round trip back.
  defp repair(nil), do: nil

  defp repair(text) do
    case :unicode.characters_to_binary(text, :utf8, :latin1) do
      bytes when is_binary(bytes) -> if String.valid?(bytes), do: bytes, else: text
      _ -> text
    end
  end

  # Custom emoji live on their own server; here they'd be ":blobcat:".
  defp without_emoji_codes(nil), do: nil
  defp without_emoji_codes(text), do: String.replace(text, ~r/:[a-zA-Z0-9_]{2,}:/, "")

  # From the formatted bio when there is one: the plain copy kept beside it has
  # its lines run together ("I existI am a human").
  defp bio(%User{bio_html: html}) when is_binary(html) and html != "", do: html |> html_text() |> plain(@bio_chars)

  defp bio(user), do: plain(user.bio, @bio_chars)

  defp hidden?(%User{blocked_at: at}, _viewer) when not is_nil(at), do: true

  defp hidden?(user, viewer) do
    user.username == Inkwell.Federation.InstanceActor.username() or
      (viewer != nil and viewer.id != user.id and Social.is_blocked_between?(viewer.id, user.id))
  end

  # The same words as the profile's follow button: accepted = pen pals.
  defp relationship(_user, nil), do: nil
  defp relationship(%{id: id}, %{id: id}), do: "self"

  defp relationship(user, viewer) do
    case Social.get_relationship(viewer.id, user.id) do
      {:ok, %{status: :accepted}} -> "pen_pals"
      {:ok, %{status: :pending}} -> "following"
      _ ->
        case Social.get_relationship(user.id, viewer.id) do
          {:ok, %{status: :pending}} -> "incoming"
          _ -> nil
        end
    end
  end

  defp letter_access(viewer, user) do
    case Letters.letter_access(viewer, user) do
      nil -> nil
      access -> to_string(access)
    end
  end

  # The newest journal entry this viewer may read. A quote of something they
  # can't read loses its "RE: …" title, and an entry with no title is named by
  # its opening words, or by its warning when it has one.
  defp latest_entry(user, viewer) do
    Entry
    |> where([e], e.user_id == ^user.id and e.status == :published and e.kind == "entry")
    |> where([e], not is_nil(e.slug))
    |> Journals.visible_to(user.id, viewer)
    |> order_by([e], desc: e.published_at)
    |> limit(1)
    |> Repo.one()
    |> case do
      nil ->
        nil

      entry ->
        entry = Journals.mask_quote(entry, viewer)
        %{title: title(entry), slug: entry.slug, published_at: entry.published_at}
    end
  end

  defp title(entry) do
    cond do
      title = plain(entry.title, 120) -> title
      entry.sensitive or entry.admin_sensitive -> plain(entry.content_warning, 90) || "Content warning"
      true -> plain(Entry.plain_text(entry.body_html), 90) || "Untitled"
    end
  end

  # Pen pals the viewer shares with someone who isn't one yet. Who someone is
  # pen pals with isn't public, so names come only from the Top Pen Pals they
  # put on their own page; anyone else is just counted.
  defp in_common(_user, nil, _relationship), do: nil
  defp in_common(_user, _viewer, relationship) when relationship in ["self", "pen_pals"], do: nil

  defp in_common(user, viewer, _relationship) do
    shared =
      from(mine in Relationship,
        join: theirs in Relationship,
        on: theirs.follower_id == ^user.id and theirs.following_id == mine.following_id,
        join: u in User,
        on: u.id == mine.following_id,
        where: mine.follower_id == ^viewer.id,
        where: mine.status == :accepted and theirs.status == :accepted,
        where: is_nil(u.blocked_at)
      )

    case Repo.one(from [mine, _theirs, _u] in shared, select: count(mine.id)) do
      0 ->
        nil

      count ->
        names =
          Repo.all(
            from [_mine, _theirs, u] in shared,
              join: t in TopFriend,
              on: t.user_id == ^user.id and t.friend_id == u.id,
              order_by: t.position,
              limit: 2,
              select: coalesce(u.display_name, u.username)
          )

        %{count: count, names: names}
    end
  end

  # Mastodon hides the "https://" of a link with a class; so do we.
  defp html_text(nil), do: nil

  defp html_text(html) do
    html
    |> String.replace(~r/<span class="invisible">[^<]*<\/span>/i, "")
    |> String.replace(~r/<\/(p|h[1-6]|li|blockquote|div)>|<br[^>]*>/i, " ")
    |> String.replace(~r/<[^>]*>/, "")
  end

  defp plain(nil, _max), do: nil

  defp plain(text, max) do
    text =
      text
      |> InkwellWeb.FederationController.decode_html_entities()
      |> String.replace(~r/\s+/u, " ")
      |> String.trim()

    cond do
      text == "" -> nil
      String.length(text) <= max -> text
      true -> (text |> String.slice(0, max) |> String.replace(~r/\s+\S*$/u, "") |> String.trim_trailing(",")) <> "…"
    end
  end
end
