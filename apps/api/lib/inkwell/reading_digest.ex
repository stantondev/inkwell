defmodule Inkwell.ReadingDigest do
  @moduledoc """
  The weekly reading email: what the people you follow wrote this week, sent
  on Sundays. Built 2026-11-30 because following a writer only ever reached
  you inside Inkwell (the Feed and an in-app notice), so the members who
  don't open the site every week never saw their pen pals' writing at all.

  It delivers writing; it never asks anyone to reply, ink or come back (the
  no-nudges rule). Kept quiet on purpose:

    * Only sent when someone you follow published something in the week.
      An empty week sends nothing.
    * Journal entries only: no stickies, imports, quote reprints, or entries
      dated outside the week (publishing old drafts doesn't count).
    * Only what the reader may read (`Journals.viewable_by?/2`), minus their
      muted words. Content-warned entries show only the warning.
    * Never a post the reader already gets through that writer's own
      newsletter (a confirmed subscriber, and the post was sent or is queued
      for the writer's weekly/count digest). Stanton, 2026-11-30: Andrew's
      subscribers mustn't get his posts twice. Followers who don't subscribe
      still get them here.
    * Followed writers = accepted follows and requests still waiting
      (the Feed shows public entries from both). Inkwell writers only.
    * Never to suspended or spam-limited accounts, fediverse/Bluesky
      placeholder addresses, anyone who turned off email
      (`email_notifications_disabled`) or this email (`reading_digest_disabled`,
      Settings → Notifications, or the link in the email).
    * Once per week per person (`settings["reading_digest_sent_for"]` + a
      unique job), so a retry or a second cron run can't send twice.

  Switched by `config :inkwell, :reading_digest` (`READING_DIGEST` on the
  API): `"on"` = everyone, `"admins"` = admins only (to see it in a real
  inbox first), anything else = off.
  """

  import Ecto.Query

  alias Inkwell.{Accounts, Journals, Redactions, Repo}
  alias Inkwell.Accounts.User
  alias Inkwell.Journals.Entry
  alias Inkwell.Social.Relationship

  require Logger

  @week_days 7
  @shown 12

  @doc "`:on`, `:admins` or `:off`."
  def mode do
    case Application.get_env(:inkwell, :reading_digest) do
      v when v in [:on, "on", true, "true"] -> :on
      v when v in [:admins, "admins"] -> :admins
      _ -> :off
    end
  end

  @doc "How many entries the email shows before \"and N more\"."
  def shown, do: @shown

  # ── Who and what ─────────────────────────────────────────────────────

  @doc """
  Members who should be considered for the week ending `until`: emailable,
  and following at least one writer who published an entry in that week.
  The per-person check (`entries_for/3`) still decides whether anything is
  sent.
  """
  def recipients(%DateTime{} = until) do
    since = DateTime.add(until, -@week_days, :day)

    query =
      from(u in User,
        where: is_nil(u.blocked_at),
        where: is_nil(u.moderation_state) or u.moderation_state != "limited",
        where: not is_nil(u.email) and u.email != "",
        where: not like(u.email, "%.fediverse.inkwell.social"),
        where: fragment("coalesce((?->>'email_notifications_disabled')::boolean, false) = false", u.settings),
        where: fragment("coalesce((?->>'reading_digest_disabled')::boolean, false) = false", u.settings),
        where:
          fragment(
            """
            EXISTS (
              SELECT 1 FROM relationships r
              JOIN entries e ON e.user_id = r.following_id
              WHERE r.follower_id = ? AND r.status IN ('accepted', 'pending')
                AND r.following_id <> ?
                AND e.status = 'published' AND e.kind = 'entry'
                AND e.published_at >= ? AND e.published_at < ?
            )
            """,
            u.id,
            u.id,
            ^since,
            ^until
          )
      )

    users = Repo.all(query)

    case mode() do
      :admins -> Enum.filter(users, &Accounts.is_admin?/1)
      _ -> users
    end
  end

  @doc """
  The entries `reader` gets for the week ending `until`, newest first, each
  with its writer preloaded. Returns `{shown, total}`.
  """
  def entries_for(%User{} = reader, %DateTime{} = until) do
    since = DateTime.add(until, -@week_days, :day)

    followed =
      from(r in Relationship,
        where: r.follower_id == ^reader.id and r.status in [:accepted, :pending],
        where: not is_nil(r.following_id) and r.following_id != ^reader.id,
        select: r.following_id
      )

    entries =
      from(e in Entry,
        join: w in User,
        on: w.id == e.user_id,
        where: e.user_id in subquery(followed),
        where: is_nil(w.blocked_at),
        where: e.status == :published and e.kind == "entry",
        where: is_nil(e.imported_from) and is_nil(e.quoted_entry_id) and is_nil(e.quoted_remote_entry_id),
        where: not is_nil(e.slug),
        where: e.published_at >= ^since and e.published_at < ^until,
        # Already in this reader's inbox through the writer's own newsletter
        # (sent, or waiting for their weekly/count digest): don't send it twice.
        where:
          not fragment(
            """
            (? IS NOT NULL OR ? IS NOT NULL OR EXISTS (
               SELECT 1 FROM newsletter_sends s
               WHERE s.entry_id = ? AND s.status NOT IN ('cancelled', 'failed')))
            AND EXISTS (
              SELECT 1 FROM newsletter_subscribers ns
              WHERE ns.writer_id = ? AND ns.status = 'confirmed'
                AND (ns.user_id = ? OR lower(ns.email) = lower(?)))
            """,
            e.newsletter_queued_at,
            e.newsletter_send_id,
            e.id,
            e.user_id,
            type(^reader.id, :binary_id),
            ^(reader.email || "")
          ),
        order_by: [desc: e.published_at],
        preload: [user: w]
      )
      |> Repo.all()
      |> Enum.filter(&Journals.viewable_by?(&1, reader))
      |> Redactions.filter_entries(Redactions.get_redacted_words(reader))

    {Enum.take(entries, @shown), length(entries)}
  end

  # ── Sending ──────────────────────────────────────────────────────────

  @doc """
  The Sunday run: queue one email job per recipient for the week ending now,
  a second apart (the email service's rate limit). Returns how many.
  """
  def enqueue_week(now \\ DateTime.utc_now()) do
    if mode() == :off do
      0
    else
      until = now |> DateTime.truncate(:second) |> Map.put(:minute, 0) |> Map.put(:second, 0)
      key = DateTime.to_iso8601(until)

      users = recipients(until)

      users
      |> Enum.with_index()
      |> Enum.each(fn {user, i} ->
        %{"user_id" => user.id, "until" => key}
        |> Inkwell.Workers.ReadingDigestWorker.new(
          schedule_in: i,
          unique: [period: 6 * 24 * 3600, keys: [:user_id, :until], states: :all]
        )
        |> Oban.insert()
      end)

      length(users)
    end
  end

  @doc """
  Send `user` the email for the week ending `until`, if they still qualify
  and there's something to read. `:sent`, `:skipped` or `{:error, reason}`.
  """
  def deliver(%User{} = user, %DateTime{} = until) do
    key = DateTime.to_iso8601(until)

    cond do
      mode() == :off -> :skipped
      not still_emailable?(user) -> :skipped
      (user.settings || %{})["reading_digest_sent_for"] == key -> :skipped
      true -> send_week(user, until, key)
    end
  end

  defp send_week(user, until, key) do
    case entries_for(user, until) do
      {[], _} ->
        :skipped

      {entries, total} ->
        case Inkwell.Email.send_reading_digest(user, entries, total, until) do
          {:ok, _} ->
            mark_sent(user, key)
            Logger.info("[ReadingDigest] Sent #{length(entries)}/#{total} entries to @#{user.username}")
            :sent

          {:error, reason} ->
            {:error, reason}
        end
    end
  end

  defp still_emailable?(%User{} = user) do
    settings = user.settings || %{}

    is_nil(user.blocked_at) and user.moderation_state != "limited" and
      is_binary(user.email) and user.email != "" and
      not String.ends_with?(user.email, ".fediverse.inkwell.social") and
      settings["email_notifications_disabled"] != true and
      settings["reading_digest_disabled"] != true and
      (mode() != :admins or Accounts.is_admin?(user))
  end

  # One key in the settings map, written in SQL so it can't overwrite a
  # settings change the member made while the email was going out.
  defp mark_sent(user, key) do
    from(u in User,
      where: u.id == ^user.id,
      update: [
        set: [
          settings:
            fragment(
              "jsonb_set(coalesce(?, '{}'::jsonb), '{reading_digest_sent_for}', to_jsonb(?::text))",
              u.settings,
              ^key
            )
        ]
      ]
    )
    |> Repo.update_all([])
  end

  @doc "Turn the weekly email off for `user` (the link in the email)."
  def turn_off(%User{} = user) do
    from(u in User,
      where: u.id == ^user.id,
      update: [
        set: [
          settings:
            fragment("jsonb_set(coalesce(?, '{}'::jsonb), '{reading_digest_disabled}', 'true'::jsonb)", u.settings)
        ]
      ]
    )
    |> Repo.update_all([])

    :ok
  end

  # ── Unsubscribe tokens ───────────────────────────────────────────────

  @salt "reading_digest_unsub"

  @doc false
  def unsubscribe_token(user_id), do: Phoenix.Token.sign(InkwellWeb.Endpoint, @salt, user_id)

  @doc "The user id in an unsubscribe token (valid for a year), or nil."
  def verify_unsubscribe_token(token) when is_binary(token) do
    case Phoenix.Token.verify(InkwellWeb.Endpoint, @salt, token, max_age: 365 * 86_400) do
      {:ok, user_id} -> user_id
      _ -> nil
    end
  end

  def verify_unsubscribe_token(_), do: nil
end
