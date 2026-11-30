defmodule Inkwell.ReadingDigestTest do
  @moduledoc """
  The weekly email of what the people you follow wrote
  (`Inkwell.ReadingDigest`): who gets it, what's in it, once a week, the off
  switches.
  """
  use InkwellWeb.ConnCase, async: false

  alias Inkwell.{ReadingDigest, Repo}
  alias Inkwell.Accounts.User
  alias Inkwell.Journals.Entry

  setup do
    prev = Application.get_env(:inkwell, :reading_digest)
    Application.put_env(:inkwell, :reading_digest, "on")
    on_exit(fn -> Application.put_env(:inkwell, :reading_digest, prev) end)
    :ok
  end

  # The week ending at the top of this hour (as the Sunday run uses).
  defp until do
    DateTime.utc_now() |> DateTime.truncate(:second) |> Map.put(:minute, 0) |> Map.put(:second, 0)
    |> DateTime.add(3600, :second)
  end

  defp follow(reader, writer, status \\ :accepted) do
    create_relationship(%{follower_id: reader.id, following_id: writer.id, status: status})
  end

  defp publish(writer, attrs \\ %{}, changes \\ []) do
    n = System.unique_integer([:positive])

    data =
      build_conn()
      |> log_in_user(writer)
      |> post(
        "/api/entries",
        Map.merge(%{title: "Post #{n}", body_html: "<p>Something I wrote today, number #{n}.</p>", privacy: "public"}, attrs)
      )
      |> json_response(201)
      |> Map.fetch!("data")

    entry = Repo.get!(Entry, data["id"])
    if changes == [], do: entry, else: entry |> Ecto.Changeset.change(changes) |> Repo.update!()
  end

  defp with_settings(user, settings),
    do: user |> Ecto.Changeset.change(settings: settings) |> Repo.update!()

  defp shown_ids(reader), do: reader |> ReadingDigest.entries_for(until()) |> elem(0) |> Enum.map(& &1.id)
  defp recipient_ids, do: until() |> ReadingDigest.recipients() |> Enum.map(& &1.id)

  test "a follower gets the week's entries from writers they follow, once" do
    writer = create_user(%{display_name: "Andrew"})
    reader = create_user()
    stranger = create_user()
    follow(reader, writer)

    entry = publish(writer)
    _not_followed = publish(stranger)

    assert reader.id in recipient_ids()
    assert shown_ids(reader) == [entry.id]

    assert ReadingDigest.deliver(reader, until()) == :sent
    reader = Repo.get!(User, reader.id)
    assert reader.settings["reading_digest_sent_for"] == DateTime.to_iso8601(until())
    assert ReadingDigest.deliver(reader, until()) == :skipped
  end

  test "an empty week sends nothing" do
    writer = create_user()
    reader = create_user()
    follow(reader, writer)

    refute reader.id in recipient_ids()
    assert ReadingDigest.deliver(reader, until()) == :skipped
  end

  test "only what the reader may read: a waiting request sees public entries only" do
    writer = create_user()
    pal = create_user()
    asked = create_user()
    follow(pal, writer)
    follow(asked, writer, :pending)
    # Friends-only needs the writer to follow back.
    follow(writer, pal)

    public = publish(writer)
    friends = publish(writer, %{privacy: "friends_only"})
    private = publish(writer, %{privacy: "private"})

    assert Enum.sort(shown_ids(pal)) == Enum.sort([public.id, friends.id])
    assert shown_ids(asked) == [public.id]
    refute private.id in shown_ids(pal)
  end

  test "imports, stickies, backdated entries and your own writing are left out" do
    writer = create_user()
    reader = create_user()
    follow(reader, writer)

    kept = publish(writer)
    _imported = publish(writer, %{}, imported_from: "livejournal")
    _old = publish(writer, %{}, published_at: DateTime.add(DateTime.utc_now(), -20, :day))
    _own = publish(reader)

    build_conn()
    |> log_in_user(writer)
    |> post("/api/stickies", %{body: "A quick thought", privacy: "public"})
    |> json_response(201)

    assert shown_ids(reader) == [kept.id]
  end

  test "posts a reader already gets through the writer's newsletter aren't sent twice" do
    writer = create_user()
    subscriber = create_user()
    follower = create_user()
    follow(subscriber, writer)
    follow(follower, writer)

    Repo.insert!(%Inkwell.Newsletter.Subscriber{
      writer_id: writer.id,
      email: String.upcase(subscriber.email),
      status: "confirmed",
      confirm_token: "c#{System.unique_integer([:positive])}",
      unsubscribe_token: "u#{System.unique_integer([:positive])}"
    })

    queued = publish(writer, %{}, newsletter_queued_at: DateTime.utc_now())
    not_in_newsletter = publish(writer)

    # The subscriber gets the queued post in the writer's digest, so only
    # the other one here; a plain follower gets both.
    assert shown_ids(subscriber) == [not_in_newsletter.id]
    assert Enum.sort(shown_ids(follower)) == Enum.sort([queued.id, not_in_newsletter.id])
  end

  test "muted words are respected" do
    writer = create_user()
    reader = create_user() |> with_settings(%{"redacted_words" => ["spoilers"]})
    follow(reader, writer)

    kept = publish(writer)
    _muted = publish(writer, %{title: "Finale spoilers ahead"})

    assert shown_ids(reader) == [kept.id]
  end

  test "off switches, suspended, spam-limited and placeholder addresses never get it" do
    writer = create_user()
    publish(writer)

    off = create_user() |> with_settings(%{"reading_digest_disabled" => true})
    all_off = create_user() |> with_settings(%{"email_notifications_disabled" => true})
    fedi = create_user(%{email: "someone@mastodon.social.fediverse.inkwell.social"})
    limited = create_user() |> Ecto.Changeset.change(moderation_state: "limited") |> Repo.update!()
    suspended = create_user() |> Ecto.Changeset.change(blocked_at: DateTime.utc_now()) |> Repo.update!()
    ok = create_user()

    for u <- [off, all_off, fedi, limited, suspended, ok], do: follow(u, writer)

    ids = recipient_ids()
    assert ok.id in ids
    for u <- [off, all_off, fedi, limited, suspended], do: refute(u.id in ids)
    assert ReadingDigest.deliver(off, until()) == :skipped
  end

  test "off by default; admins mode sends only to admins" do
    writer = create_user()
    publish(writer)
    member = create_user()
    admin = create_user() |> Ecto.Changeset.change(role: "admin") |> Repo.update!()
    follow(member, writer)
    follow(admin, writer)

    Application.put_env(:inkwell, :reading_digest, nil)
    assert ReadingDigest.mode() == :off
    assert ReadingDigest.enqueue_week() == 0
    assert ReadingDigest.deliver(member, until()) == :skipped

    Application.put_env(:inkwell, :reading_digest, "admins")
    assert recipient_ids() == [admin.id]
    assert ReadingDigest.deliver(member, until()) == :skipped
  end

  test "the Sunday run sends each person their week through the worker" do
    writer = create_user()
    reader = create_user()
    follow(reader, writer)
    publish(writer)

    now = DateTime.add(DateTime.utc_now(), 3600, :second)
    assert ReadingDigest.enqueue_week(now) >= 1

    reader = Repo.get!(User, reader.id)
    assert is_binary(reader.settings["reading_digest_sent_for"])
  end

  test "the email: subject names the writers, warnings hide the text, extras link to the Feed" do
    andrew = create_user(%{display_name: "Andrew"})
    laura = create_user(%{display_name: "Laura"})
    reader = create_user()
    follow(reader, andrew)
    follow(reader, laura)

    publish(laura, %{title: "Quiet morning", body_html: "<p>The kettle and the rain.</p>"})
    publish(andrew, %{title: "Hard week", body_html: "<p>Secret opening</p>", sensitive: true, content_warning: "grief"})

    {entries, total} = ReadingDigest.entries_for(reader, until())
    assert Inkwell.Email.reading_digest_subject(entries) == "New from Andrew and Laura this week"

    html = Inkwell.Email.reading_digest_html(entries, total + 3, until(), "https://x/stop")
    assert html =~ "The kettle and the rain."
    assert html =~ "Content warning: grief"
    refute html =~ "Secret opening"
    assert html =~ "And 3 more in your Feed"
    assert html =~ "?from=weekly"
    assert html =~ "https://x/stop"
  end

  test "the unsubscribe link turns off only the weekly email" do
    reader = create_user()
    token = ReadingDigest.unsubscribe_token(reader.id)

    build_conn()
    |> post("/api/email-notifications/unsubscribe?list=weekly&token=#{token}")
    |> json_response(200)

    settings = Repo.get!(User, reader.id).settings
    assert settings["reading_digest_disabled"] == true
    refute settings["email_notifications_disabled"]

    # A token for the weekly email can't turn off every email, and vice versa.
    build_conn() |> post("/api/email-notifications/unsubscribe?token=#{token}") |> json_response(200)
    refute Repo.get!(User, reader.id).settings["email_notifications_disabled"]
  end

  test "the setting saves only as true or false" do
    reader = create_user()

    build_conn()
    |> log_in_user(reader)
    |> patch("/api/me", %{settings: %{reading_digest_disabled: true}})
    |> json_response(200)

    assert Repo.get!(User, reader.id).settings["reading_digest_disabled"] == true

    build_conn()
    |> log_in_user(reader)
    |> patch("/api/me", %{settings: %{reading_digest_disabled: "yes please"}})
    |> json_response(200)

    refute Map.has_key?(Repo.get!(User, reader.id).settings, "reading_digest_disabled")
  end
end
