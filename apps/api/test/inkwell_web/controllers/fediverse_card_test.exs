defmodule InkwellWeb.FediverseCardTest do
  @moduledoc "GET /api/fediverse/card, the calling card for a Mastodon or other fediverse account."
  use InkwellWeb.ConnCase, async: false

  alias Inkwell.Federation.{RemoteActorSchema, RemoteEntry}
  alias Inkwell.Moderation.FediverseBlocks
  alias Inkwell.Repo
  alias Inkwell.Social.Relationship

  defp actor(attrs \\ %{}) do
    n = System.unique_integer([:positive])

    %RemoteActorSchema{
      ap_id: "https://social.example/users/ada#{n}",
      username: "Ada#{n}",
      domain: "social.example",
      display_name: "Ada :blobcat:",
      avatar_url: "https://social.example/ada.png",
      inbox: "https://social.example/inbox",
      public_key_pem: "x",
      raw_data: %{
        "type" => "Person",
        "url" => "https://social.example/@ada#{n}",
        "published" => "2022-11-05T00:00:00Z",
        "summary" => ~s(<p>Engines &amp; tea.</p><p><a href="https://ada.example"><span class="invisible">https://</span><span>ada.example</span></a></p>)
      }
    }
    |> Map.merge(attrs)
    |> Repo.insert!()
  end

  defp remote_post(actor, attrs) do
    %RemoteEntry{
      ap_id: "https://social.example/p/#{System.unique_integer([:positive])}",
      body_html: "<p>Hello from afar</p>",
      published_at: ~U[2026-11-01 10:00:00.000000Z],
      remote_actor_id: actor.id
    }
    |> Map.merge(attrs)
    |> Repo.insert!()
  end

  defp card(handle, viewer \\ nil) do
    conn = if viewer, do: build_conn() |> log_in_user(viewer), else: build_conn()
    get(conn, "/api/fediverse/card", %{"handle" => handle})
  end

  defp data(actor, viewer \\ nil),
    do: card("#{actor.username}@#{actor.domain}", viewer) |> json_response(200) |> Map.fetch!("data")

  defp follow(attrs), do: Repo.insert!(struct(Relationship, attrs))

  test "shows who they are, from what we already have" do
    ada = actor()
    card = data(ada)
    assert card["display_name"] == "Ada"
    assert card["bio"] == "Engines & tea. ada.example"
    assert card["profile_url"] == ada.raw_data["url"]
    assert card["joined_at"] =~ "2022-11-05"
    assert card["bot"] == false
    assert card["latest_entry"] == nil
    assert card["relationship"] == nil
    assert card["letter_access"] == nil
  end

  test "the handle works with or without @ and in any case" do
    ada = actor()
    assert card("@#{String.upcase(ada.username)}@Social.Example") |> json_response(200)
    for bad <- ["nobody@social.example", "ada", "", "a@b@c"], do: assert(card(bad) |> json_response(404))
    assert build_conn() |> get("/api/fediverse/card") |> json_response(400)
  end

  test "their latest post here, named by its warning when it has one" do
    ada = actor()
    remote_post(ada, %{})
    newest = remote_post(ada, %{published_at: ~U[2026-11-02 10:00:00.000000Z], sensitive: true, content_warning: "Spiders"})
    remote_post(ada, %{published_at: ~U[2026-11-03 10:00:00.000000Z], source: "mention"})
    assert %{"id" => id, "title" => "Spiders"} = data(ada)["latest_entry"]
    assert id == newest.id
  end

  test "says who follows whom, and offers a letter once connected" do
    ada = actor()
    me = create_user()
    out = follow(%{follower_id: me.id, remote_actor_id: ada.id, status: :pending})
    assert %{"relationship" => "requested", "follows_you" => false, "letter_access" => nil} = data(ada, me)

    out |> Ecto.Changeset.change(status: :accepted) |> Repo.update!()
    follow(%{following_id: me.id, remote_actor_id: ada.id, status: :accepted})
    assert %{"relationship" => "following", "follows_you" => true, "letter_access" => "letter"} = data(ada, me)
  end

  test "no card for an account or server the reader blocked, or one Inkwell has" do
    ada = actor()
    me = create_user()
    {:ok, _} = FediverseBlocks.block_remote_actor(me.id, ada.id)
    assert card("#{ada.username}@social.example", me) |> json_response(404)
    assert data(ada)

    {:ok, _} = FediverseBlocks.admin_block_domain("social.example")
    assert card("#{ada.username}@social.example") |> json_response(404)
  end

  test "only https links and pictures come through, and broken accents are mended" do
    ada =
      actor(%{
        display_name: "AndrÃ©",
        avatar_url: "http://social.example/a.png",
        raw_data: %{"type" => "Service", "url" => "javascript:alert(1)", "summary" => "<p>déjà vu</p>"}
      })

    card = data(ada)
    assert card["display_name"] == "André"
    assert card["bio"] == "déjà vu"
    assert card["avatar_url"] == nil
    assert card["profile_url"] == nil
    assert card["joined_at"] == nil
    assert card["bot"] == true
  end
end
