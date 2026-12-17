defmodule InkwellWeb.CallingCardTest do
  @moduledoc "GET /api/users/:username/card, the card that opens on a writer's name."
  use InkwellWeb.ConnCase, async: false

  alias Inkwell.{Journals, Repo, Social}

  defp card(user, viewer \\ nil) do
    conn = if viewer, do: build_conn() |> log_in_user(viewer), else: build_conn()
    get(conn, "/api/users/#{user.username}/card")
  end

  defp data(user, viewer \\ nil), do: card(user, viewer) |> json_response(200) |> Map.fetch!("data")

  defp publish(user, attrs) do
    {:ok, entry} =
      Journals.create_entry(
        Map.merge(%{"user_id" => user.id, "title" => "An entry", "body_html" => "<p>words</p>", "privacy" => "public"}, attrs)
      )

    entry
  end

  defp pen_pals(a, b) do
    {:ok, _} = Social.follow(a.id, b.id)
    {:ok, _} = Social.accept_follow(a.id, b.id)
  end

  defp set(user, changes), do: user |> Ecto.Changeset.change(changes) |> Repo.update!()

  test "a signed-out reader gets who they are and their latest public entry" do
    writer = create_user() |> set(%{bio: "Tea &amp; weather", profile_status: "  on the\n train ", pronouns: "they/them"})
    publish(writer, %{"title" => "Older", "published_at" => ~U[2026-01-01 10:00:00.000000Z]})
    publish(writer, %{"title" => "Newer", "published_at" => ~U[2026-02-01 10:00:00.000000Z]})
    publish(writer, %{"title" => "Secret", "privacy" => "private"})

    card = data(writer)
    assert card["bio"] == "Tea & weather"
    assert card["status"] == "on the train"
    assert card["latest_entry"]["title"] == "Newer"
    assert card["latest_entry"]["slug"]
    assert card["relationship"] == nil
    assert card["letter_access"] == nil
    assert card["in_common"] == nil
    refute Map.has_key?(card, "email")
    refute Map.has_key?(card, "settings")
  end

  test "drafts and stickies are never the latest entry; a writer with none has none" do
    writer = create_user()
    {:ok, _} = Journals.create_draft(%{"user_id" => writer.id, "title" => "Draft", "body_html" => "<p>x</p>"})
    publish(writer, %{"kind" => "sticky", "title" => nil})
    assert data(writer)["latest_entry"] == nil
  end

  test "a long bio is cut at a word" do
    writer = create_user() |> set(%{bio: String.duplicate("marmalade ", 60)})
    bio = data(writer)["bio"]
    assert String.length(bio) <= 221
    assert String.ends_with?(bio, "marmalade…")
  end

  test "a formatted bio keeps its lines apart" do
    writer = create_user() |> set(%{bio: "I existI write", bio_html: "<h2>I exist</h2><p>I <em>write</em></p><ul><li>tea</li></ul>"})
    assert data(writer)["bio"] == "I exist I write tea"
  end

  test "pen pals see pen-pals-only entries, and can write a letter" do
    writer = create_user()
    pal = create_user()
    stranger = create_user()
    pen_pals(pal, writer)
    publish(writer, %{"title" => "For pen pals", "privacy" => "friends_only"})

    card = data(writer, pal)
    assert card["relationship"] == "pen_pals"
    assert card["letter_access"] == "letter"
    assert card["latest_entry"]["title"] == "For pen pals"
    assert data(writer, stranger)["latest_entry"] == nil
  end

  test "says when you follow them, when they asked you, and when it's you" do
    writer = create_user()
    reader = create_user()
    {:ok, _} = Social.follow(reader.id, writer.id)
    assert data(writer, reader)["relationship"] == "following"
    assert data(reader, writer)["relationship"] == "incoming"
    assert data(writer, writer)["relationship"] == "self"
  end

  test "an untitled entry goes by its opening, or by its warning" do
    writer = create_user()
    publish(writer, %{"title" => "", "body_html" => "<p>It rained &amp; rained.</p>"})
    assert data(writer)["latest_entry"]["title"] == "It rained & rained."

    other = create_user()
    publish(other, %{"title" => "", "body_html" => "<p>The grim part.</p>", "sensitive" => true, "content_warning" => "Hospital"})
    assert data(other)["latest_entry"]["title"] == "Hospital"
  end

  test "a quote of something the reader can't read doesn't give away its title" do
    original_writer = create_user()
    writer = create_user()
    original = publish(original_writer, %{"title" => "Hidden later"})
    publish(writer, %{"title" => "RE: Hidden later", "body_html" => "<p>My thoughts</p>", "quoted_entry_id" => original.id})
    set(original, %{privacy: :private})
    assert data(writer)["latest_entry"]["title"] == "My thoughts"
  end

  test "shared pen pals are counted, and named only from the writer's public Top Pen Pals" do
    writer = create_user()
    reader = create_user()
    shown = create_user() |> set(%{display_name: "Shown Friend"})
    quiet = create_user() |> set(%{display_name: "Quiet Friend"})
    for friend <- [shown, quiet], person <- [writer, reader], do: pen_pals(person, friend)

    assert data(writer, reader)["in_common"] == %{"count" => 2, "names" => []}

    {:ok, _} = Social.update_top_friends(writer.id, [%{"friend_id" => shown.id, "position" => 1}])
    assert data(writer, reader)["in_common"] == %{"count" => 2, "names" => ["Shown Friend"]}

    set(quiet, %{blocked_at: DateTime.utc_now()})
    assert data(writer, reader)["in_common"]["count"] == 1
  end

  test "no card for unknown or suspended accounts, or across a block either way" do
    assert build_conn() |> get("/api/users/nobody_here/card") |> json_response(404)

    suspended = create_user() |> set(%{blocked_at: DateTime.utc_now()})
    assert card(suspended) |> json_response(404)

    a = create_user()
    b = create_user()
    {:ok, _} = Social.block(a.id, b.id)
    assert card(a, b) |> json_response(404)
    assert card(b, a) |> json_response(404)
  end

  test "the off switch keeps only a true or false" do
    user = create_user()
    conn = fn -> build_conn() |> log_in_user(user) end
    conn.() |> patch("/api/me", %{"settings" => %{"calling_cards" => false}}) |> json_response(200)
    assert Repo.reload!(user).settings["calling_cards"] == false
    conn.() |> patch("/api/me", %{"settings" => %{"calling_cards" => "<b>"}}) |> json_response(200)
    refute Map.has_key?(Repo.reload!(user).settings, "calling_cards")
  end
end
