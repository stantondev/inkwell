defmodule Inkwell.ProfileHomeTest do
  use InkwellWeb.ConnCase, async: true

  import Inkwell.Factory

  import Ecto.Query
  alias Inkwell.{ProfileHome, Repo}

  defp plus(user), do: user |> Ecto.Changeset.change(subscription_tier: "plus", subscription_status: "active") |> Repo.update!()

  defp shape(home) do
    for s <- home["sections"] do
      {s["style"], for(c <- s["columns"], do: {c["span"], Enum.map(c["blocks"], & &1["type"])})}
    end
  end

  describe "from_legacy/1" do
    test "a free account gets the classic page in the default order" do
      user = create_user()
      home = ProfileHome.from_legacy(user)

      assert home["width"] == "standard"

      assert shape(home) == [
               {"columns", [{12, ["profile_card"]}]},
               {"columns", [{12, ["divider"]}]},
               {"columns", [{12, ["pinned"]}]},
               {"columns",
                [
                  {9, ["entries"]},
                  {3, ~w[top_pals tags support newsletter series guestbook music custom_html rss]}
                ]}
             ]
    end

    test "a free account's saved Plus layout isn't shown (it wasn't before)" do
      user = create_user() |> Ecto.Changeset.change(profile_layout: "minimal", profile_widgets: %{"order" => ["guestbook"]}) |> Repo.update!()
      assert ProfileHome.from_legacy(user) == ProfileHome.from_legacy(create_user()) |> Map.put("width", "standard")
      assert [{"columns", _} | _] = shape(ProfileHome.from_legacy(user))
    end

    test "Plus: saved order first, new widgets after, hidden ones left out" do
      user =
        create_user()
        |> plus()
        |> Ecto.Changeset.change(profile_widgets: %{"order" => ["guestbook", "about", "entries", "music"], "hidden" => ["tags"]})
        |> Repo.update!()

      [_, _, _, {"columns", [{9, ["entries"]}, {3, side}]}] = shape(ProfileHome.from_legacy(user))
      assert side == ~w[guestbook music top_pals support newsletter series custom_html rss]
    end

    test "Plus wide and magazine: entries, then widgets poured into columns" do
      user = create_user() |> plus() |> Ecto.Changeset.change(profile_layout: "magazine") |> Repo.update!()
      home = ProfileHome.from_legacy(user)

      assert [_, _, _, {"columns", [{12, ["entries"]}]}, {"columns", [{12, ["divider"]}]}, {"flow", [{12, widgets}]}] = shape(home)
      assert List.last(widgets) == "rss"

      entries = home["sections"] |> Enum.at(3) |> get_in(["columns", Access.at(0), "blocks", Access.at(0)])
      assert entries["config"] == %{"display" => "magazine"}
    end

    test "Plus minimal: narrow page, every widget on its own row" do
      user = create_user() |> plus() |> Ecto.Changeset.change(profile_layout: "minimal") |> Repo.update!()
      home = ProfileHome.from_legacy(user)

      assert home["width"] == "narrow"
      assert length(home["sections"]) == 3 + 2 + 9
    end

    test "block ids are unique and stable" do
      home = ProfileHome.from_legacy(create_user())
      ids = ProfileHome.block_ids(home)
      assert ids == Enum.uniq(ids)
      assert "b-entries" in ids and "b-profile-card" in ids
      assert {:ok, ^home} = ProfileHome.normalize(home)
    end
  end

  describe "normalize/1" do
    test "drops unknown blocks, keys and second copies; keeps the card and entries" do
      {:ok, home} =
        ProfileHome.normalize(%{
          "width" => "giant",
          "evil" => "x",
          "sections" => [
            %{"id" => "s-a", "style" => "weird", "columns" => [
              %{"id" => "c-a", "span" => 40, "blocks" => [
                %{"id" => "b-g", "type" => "guestbook", "config" => %{"html" => "<script>"}},
                %{"id" => "b-g", "type" => "guestbook"},
                %{"id" => "b-x", "type" => "iframe"},
                %{"id" => "BAD ID", "type" => "divider"},
                "nonsense"
              ]}
            ]}
          ]
        })

      assert home["width"] == "standard"
      refute Map.has_key?(home, "evil")
      types = for s <- home["sections"], c <- s["columns"], b <- c["blocks"], do: b["type"]
      assert types == ["profile_card", "guestbook", "divider", "entries"]
      guestbook = home["sections"] |> Enum.at(1) |> get_in(["columns", Access.at(0), "blocks", Access.at(0)])
      assert guestbook["config"] == %{}
      assert home["sections"] |> Enum.at(1) |> get_in(["columns", Access.at(0), "span"]) == 12
      ids = ProfileHome.block_ids(home)
      assert ids == Enum.uniq(ids)
      assert Enum.all?(ids, &Regex.match?(~r/^[a-z0-9][a-z0-9_-]*$/, &1))
    end

    test "columns that ask for more than the grid are scaled back" do
      {:ok, home} =
        ProfileHome.normalize(%{"sections" => [%{"style" => "columns", "columns" => [
          %{"span" => 12, "blocks" => [%{"type" => "entries"}]},
          %{"span" => 12, "blocks" => [%{"type" => "profile_card"}]}
        ]}]})

      spans = for c <- hd(home["sections"])["columns"], do: c["span"]
      assert Enum.sum(spans) <= 12
    end

    test "tiles get sizes, other sections don't" do
      {:ok, home} =
        ProfileHome.normalize(%{"sections" => [%{"style" => "tiles", "columns" => [
          %{"blocks" => [%{"type" => "top_pals", "size" => %{"w" => 9, "h" => 2}}, %{"type" => "tags"}]}
        ]}]})

      [_, tiles, _] = home["sections"]
      [a, b] = hd(tiles["columns"])["blocks"]
      assert a["size"] == %{"w" => 4, "h" => 2}
      assert b["size"] == %{"w" => 1, "h" => 1}
    end

    test "keeps a known background pattern and drops anything else" do
      home = ProfileHome.from_legacy(%{profile_layout: "classic", profile_widgets: %{}, subscription_tier: "free"})

      for pattern <- ProfileHome.patterns() do
        assert {:ok, %{"pattern" => ^pattern}} = ProfileHome.normalize(Map.put(home, "pattern", pattern))
      end

      assert {:ok, %{"pattern" => "none"}} = ProfileHome.normalize(home)
      assert {:ok, %{"pattern" => "none"}} = ProfileHome.normalize(Map.put(home, "pattern", "url(javascript:1)"))
      assert {:ok, %{"pattern" => "none"}} = ProfileHome.normalize(Map.put(home, "pattern", %{"x" => 1}))
    end

    test "rejects things that aren't a home" do
      assert {:error, _} = ProfileHome.normalize(nil)
      assert {:error, _} = ProfileHome.normalize(%{})
      assert {:error, _} = ProfileHome.normalize(%{"sections" => "no"})
    end
  end

  describe "saving from the Arrange my page editor" do
    defp png_upload(user) do
      png = <<0x89, "PNG", 13, 10, 26, 10>> <> :binary.copy(<<0>>, 64)
      {:ok, img} = Inkwell.Images.store(user.id, png, filename: "x.png")
      img.id
    end

    test "anyone can save, it's cleaned, and the page shows it", %{conn: conn} do
      user = create_user()

      home = %{
        "sections" => [
          %{"columns" => [%{"span" => 12, "blocks" => [%{"type" => "profile_card"}]}]},
          %{"columns" => [
            %{"span" => 6, "blocks" => [%{"type" => "note", "config" => %{"title" => "Hi", "body" => "<b>a</b>\r\n\r\n\r\n\r\nb", "style" => "sticky", "color" => "mauve"}}]},
            %{"span" => 6, "blocks" => [%{"type" => "quote", "config" => %{"text" => "Words", "cite" => "Me"}}, %{"type" => "now", "config" => %{"items" => [%{"label" => "Reading", "value" => "Middlemarch"}, %{"label" => "", "value" => ""}]}}]}
          ]},
          %{"columns" => [%{"blocks" => [
            %{"type" => "links", "config" => %{"items" => [%{"label" => "Site", "url" => "example.com"}, %{"label" => "Bad", "url" => "javascript:alert(1)"}]}},
            %{"type" => "countdown", "config" => %{"label" => "Spring", "date" => "2027-03-20"}},
            %{"type" => "countdown", "config" => %{"label" => "Never", "date" => "soon"}}
          ]}]}
        ]
      }

      data = conn |> log_in_user(user) |> put("/api/me/home", %{"home" => home}) |> json_response(200) |> Map.fetch!("data")
      blocks = for s <- data["sections"], c <- s["columns"], b <- c["blocks"], into: %{}, do: {b["type"] <> "#" <> b["id"], b}
      by_type = fn t -> blocks |> Enum.filter(fn {k, _} -> String.starts_with?(k, t <> "#") end) |> Enum.map(&elem(&1, 1)) end

      [note] = by_type.("note")
      assert note["config"] == %{"title" => "Hi", "body" => "<b>a</b>\n\nb", "style" => "sticky", "color" => "yellow"}
      [now] = by_type.("now")
      assert now["config"]["items"] == [%{"label" => "Reading", "value" => "Middlemarch"}]
      [links] = by_type.("links")
      assert links["config"]["items"] == [%{"label" => "Site", "url" => "https://example.com"}]
      dates = by_type.("countdown") |> Enum.map(& &1["config"]["date"]) |> Enum.sort_by(&(&1 || ""))
      assert dates == [nil, "2027-03-20"]
      # entries put back
      assert Enum.any?(Map.keys(blocks), &String.starts_with?(&1, "entries#"))

      shown = conn |> get("/api/users/#{user.username}") |> json_response(200)
      assert shown["data"]["profile_home"] == data
    end

    test "photos must be the writer's own uploads", %{conn: conn} do
      me = create_user()
      other = create_user()
      mine = png_upload(me)
      theirs = png_upload(other)

      home = %{"sections" => [%{"columns" => [%{"blocks" => [
        %{"type" => "photo", "config" => %{"image_id" => mine, "caption" => "Cat", "style" => "polaroid"}},
        %{"type" => "photo", "config" => %{"image_id" => theirs}}
      ]}]}]}

      data = conn |> log_in_user(me) |> put("/api/me/home", %{"home" => home}) |> json_response(200) |> Map.fetch!("data")
      ids = for s <- data["sections"], c <- s["columns"], b <- c["blocks"], b["type"] == "photo", do: b["config"]["image_id"]
      assert ids == [mine, nil]
      assert ProfileHome.image_ids(data) == [mine]
    end

    test "a widget photo isn't cleaned up as an orphan", %{conn: conn} do
      me = create_user()
      id = png_upload(me)
      old = DateTime.add(DateTime.utc_now(), -3, :day)
      Repo.update_all(from(i in Inkwell.Journals.EntryImage, where: i.id == ^id), set: [inserted_at: old])

      conn |> log_in_user(me) |> put("/api/me/home", %{"home" => %{"sections" => [%{"columns" => [%{"blocks" => [%{"type" => "photo", "config" => %{"image_id" => id}}]}]}]}}) |> json_response(200)
      Inkwell.Journals.cleanup_orphaned_images(24)
      assert Repo.get(Inkwell.Journals.EntryImage, id)
    end

    test "rejects things that aren't a page", %{conn: conn} do
      user = create_user()
      conn = log_in_user(conn, user)
      assert conn |> put("/api/me/home", %{"home" => %{"sections" => "x"}}) |> json_response(422)
      assert build_conn() |> log_in_user(user) |> put("/api/me/home", %{"nope" => 1}) |> json_response(422)
      assert build_conn() |> put("/api/me/home", %{"home" => %{"sections" => []}}) |> json_response(401)
    end

    test "the old layout fields no longer change the page", %{conn: conn} do
      user = create_user() |> plus()
      conn |> log_in_user(user) |> patch("/api/me", %{"profile_layout" => "minimal", "profile_widgets" => %{"order" => ["music"]}}) |> json_response(200)
      user = Repo.reload(user)
      assert user.profile_layout == nil
      assert user.profile_home == nil
    end
  end

  test "entries can show only the latest few" do
    {:ok, home} =
      ProfileHome.normalize(%{"sections" => [%{"columns" => [%{"blocks" => [
        %{"type" => "entries", "config" => %{"display" => "cards", "limit" => 6, "x" => 1}}
      ]}]}]})

    entries = Enum.find(for(s <- home["sections"], c <- s["columns"], b <- c["blocks"], do: b), &(&1["type"] == "entries"))
    assert entries["config"] == %{"display" => "cards", "limit" => 6}

    {:ok, home} = ProfileHome.normalize(%{"sections" => [%{"columns" => [%{"blocks" => [%{"type" => "entries", "config" => %{"limit" => 500}}]}]}]})
    entries = Enum.find(for(s <- home["sections"], c <- s["columns"], b <- c["blocks"], do: b), &(&1["type"] == "entries"))
    assert entries["config"] == %{}
  end

  describe "stickers" do
    defp page_with(stickers) do
      %{
        "sections" => [
          %{"columns" => [%{"blocks" => [%{"id" => "b-card", "type" => "profile_card"}]}]},
          %{"columns" => [%{"blocks" => [%{"id" => "b-note", "type" => "note"}, %{"id" => "b-pic", "type" => "photo"}]}]}
        ],
        "stickers" => stickers
      }
    end

    test "are kept on their block, clamped, and dropped when their block or key is unknown" do
      {:ok, home} =
        ProfileHome.normalize(
          page_with([
            %{"id" => "k-1", "key" => "stamp", "anchor" => "b-card", "edge" => "top", "x" => 140, "y" => -500, "rotate" => 900, "scale" => 9, "extra" => 1},
            %{"id" => "k-2", "key" => "daisy", "anchor" => "b-note", "edge" => "free", "x" => 50, "y" => 50},
            %{"id" => "k-3", "key" => "daisy", "anchor" => "b-pic", "edge" => "free", "x" => 40.25, "y" => 70},
            %{"id" => "k-4", "key" => "not-a-sticker", "anchor" => "b-card"},
            %{"id" => "k-5", "key" => "heart", "anchor" => "b-gone"},
            %{"id" => "k-1", "key" => "heart", "anchor" => "b-card", "edge" => "bottom", "y" => 99},
            "junk"
          ])
        )

      [a, b, c, d] = home["stickers"]
      assert a == %{"id" => "k-1", "key" => "stamp", "anchor" => "b-card", "edge" => "top", "x" => 110.0, "y" => -48.0, "rotate" => 180, "scale" => 2.5}
      # Anywhere on any card.
      assert b["edge"] == "free" and b["y"] == 50.0
      assert c["edge"] == "free" and c["x"] == 40.3 and c["y"] == 70.0
      # A duplicate id gets a new one; bottom offsets are clamped too.
      assert d["id"] != "k-1" and d["edge"] == "bottom" and d["y"] == 48.0
    end

    test "Plus packs only for Plus members; at most 30" do
      plus = %{"id" => "k-p", "key" => "wax-seal", "anchor" => "b-card"}
      {:ok, home} = ProfileHome.normalize(page_with([plus]), plus: false)
      assert home["stickers"] == []
      {:ok, home} = ProfileHome.normalize(page_with([plus]), plus: true)
      assert length(home["stickers"]) == 1

      many = for i <- 1..40, do: %{"id" => "k-#{i}", "key" => "star", "anchor" => "b-note"}
      {:ok, home} = ProfileHome.normalize(page_with(many))
      assert length(home["stickers"]) == 30
    end

    test "saving through the API drops a free member's Plus stickers", %{conn: conn} do
      user = create_user()

      data =
        conn
        |> log_in_user(user)
        |> put("/api/me/home", %{"home" => page_with([
          %{"key" => "wax-seal", "anchor" => "b-card"},
          %{"key" => "stamp", "anchor" => "b-card", "x" => 90, "y" => -10, "rotate" => 8}
        ])})
        |> json_response(200)
        |> Map.fetch!("data")

      assert [%{"key" => "stamp", "rotate" => 8}] = data["stickers"]
    end
  end

  describe "Looks" do
    defp page(extra \\ %{}), do: Map.merge(%{"sections" => []}, extra)

    test "a known Look is kept; anything else leaves the page as it was" do
      for look <- ProfileHome.looks() do
        assert {:ok, %{"look" => ^look}} = ProfileHome.normalize(page(%{"look" => look}))
      end

      {:ok, plain} = ProfileHome.normalize(page())
      refute Map.has_key?(plain, "look")

      for bad <- ["none", "TRAIN", "<script>", nil, 3, %{}, ["train"]] do
        assert {:ok, ^plain} = ProfileHome.normalize(page(%{"look" => bad}))
      end
    end

    test "the web app's list of Looks is the same as this one" do
      source = File.read!(Path.expand("../../../web/src/lib/page-looks.ts", __DIR__))
      ids = Regex.scan(~r/^\s*\{ id: "([a-z]+)", name:/m, source) |> Enum.map(&List.last/1)
      assert ids == ProfileHome.looks()
    end

    test "taking a Look off gives back exactly the page there was before" do
      home = %{
        "width" => "narrow",
        "pattern" => "stars",
        "sections" => [%{"id" => "s-a", "style" => "columns", "columns" => [%{"id" => "c-a", "span" => 12, "blocks" => [%{"id" => "b-n", "type" => "note", "config" => %{"body" => "hi"}}]}]}]
      }

      {:ok, before} = ProfileHome.normalize(home)
      {:ok, wearing} = ProfileHome.normalize(Map.put(before, "look", "roses"))
      assert Map.delete(wearing, "look") == before
    end

    test "cards can be half or full width on phones" do
      block = fn phone -> %{"id" => "b-n", "type" => "note", "config" => %{"body" => "hi"}, "phone" => phone} end
      section = fn phone -> [%{"id" => "s-a", "style" => "columns", "columns" => [%{"id" => "c-a", "span" => 12, "blocks" => [block.(phone)]}]}] end
      kept = fn phone ->
        {:ok, home} = ProfileHome.normalize(%{"sections" => section.(phone)})
        home["sections"] |> Enum.flat_map(& &1["columns"]) |> Enum.flat_map(& &1["blocks"]) |> Enum.find(&(&1["id"] == "b-n"))
      end

      assert kept.("half")["phone"] == "half"
      assert kept.("full")["phone"] == "full"
      refute Map.has_key?(kept.("third"), "phone")
      refute Map.has_key?(kept.(nil), "phone")
    end

    test "a sticker placed on a phone says so" do
      sticker = fn keep -> %{"id" => "k-1", "key" => "heart", "anchor" => "b-profile-card", "edge" => "free", "x" => 50, "y" => 50, "rotate" => 0, "scale" => 1, "keep" => keep} end
      sections = [%{"id" => "s-p", "style" => "columns", "columns" => [%{"id" => "c-p", "span" => 12, "blocks" => [%{"id" => "b-profile-card", "type" => "profile_card", "config" => %{}}]}]}]

      {:ok, home} = ProfileHome.normalize(%{"sections" => sections, "stickers" => [sticker.(true)]})
      assert [%{"keep" => true}] = home["stickers"]

      {:ok, home} = ProfileHome.normalize(%{"sections" => sections, "stickers" => [sticker.("yes")]})
      refute Map.has_key?(hd(home["stickers"]), "keep")
    end

    test "a sticker remembers that it was placed with a Look on" do
      sticker = %{"id" => "k-1", "key" => "moon", "anchor" => "scene", "edge" => "free", "x" => 50, "y" => 50, "rotate" => 0, "scale" => 1}
      saved = fn extra -> {:ok, home} = ProfileHome.normalize(page(%{"stickers" => [Map.merge(sticker, extra)]}), plus: true); hd(home["stickers"]) end

      assert saved.(%{"look" => true})["look"] == true
      for no <- [%{}, %{"look" => false}, %{"look" => "train"}, %{"look" => nil}], do: refute(Map.has_key?(saved.(no), "look"))
    end

    test "a sticker can sit anywhere across the wide scene a computer shows, but not off a card" do
      sticker = %{"id" => "k-1", "key" => "star", "edge" => "free", "y" => 60, "rotate" => 0, "scale" => 1}
      at = fn anchor, x ->
        {:ok, home} = ProfileHome.normalize(page(%{"look" => "fresh", "stickers" => [Map.merge(sticker, %{"anchor" => anchor, "x" => x})]}))
        hd(home["stickers"])["x"]
      end

      assert at.("scene", 145) == 145.0
      assert at.("scene", -900) == -100.0
      assert at.("b-entries", 145) == 110.0
    end

    test "a sticker on the scene stays there, with or without a Look on" do
      sticker = %{"id" => "k-1", "key" => "star", "anchor" => "scene", "edge" => "free", "x" => 70, "y" => 60, "rotate" => 12, "scale" => 1.4}

      for look <- ["atlas", nil] do
        {:ok, home} = ProfileHome.normalize(page(%{"look" => look, "stickers" => [sticker]}))
        assert [%{"anchor" => "scene", "edge" => "free", "x" => 70.0, "y" => 60.0}] = home["stickers"]
        assert {:ok, ^home} = ProfileHome.normalize(home)
      end

      # A card that isn't on the page still can't hold one.
      {:ok, home} = ProfileHome.normalize(page(%{"stickers" => [%{sticker | "anchor" => "b-gone"}]}))
      assert home["stickers"] == []
    end

    test "a save from Decorate isn't counted as Arrange my page", %{conn: conn} do
      user = create_user()
      conn = log_in_user(conn, user)
      used = fn -> Inkwell.Repo.query!("SELECT count(*) FROM feature_members WHERE feature = 'arrange' AND user_id = $1", [Ecto.UUID.dump!(user.id)]).rows end

      assert %{"data" => %{"look" => "shore"}} =
               conn |> put("/api/me/home", %{"home" => page(%{"look" => "shore"}), "editor" => "decorate"}) |> json_response(200)

      assert used.() == [[0]]
      conn |> put("/api/me/home", %{"home" => page()}) |> json_response(200)
      assert used.() == [[1]]
    end

    test "wearing a Look from Customize or setup changes that and nothing else", %{conn: conn} do
      user = create_user() |> plus()
      sticker = %{"id" => "k1", "key" => hd(ProfileHome.plus_sticker_keys()), "anchor" => "b-entries", "edge" => "top", "x" => 20, "y" => 0, "rotate" => 5, "scale" => 1}
      {:ok, home} = ProfileHome.normalize(page(%{"pattern" => "lines", "stickers" => [sticker]}))
      user = user |> Ecto.Changeset.change(profile_home: home, subscription_tier: "free") |> Repo.update!()
      wear = fn body -> conn |> log_in_user(user) |> put("/api/me/home/look", body) end
      stored = fn -> Repo.get!(Inkwell.Accounts.User, user.id).profile_home end

      assert %{"data" => %{"look" => "fresh"}} = wear.(%{"look" => "fresh"}) |> json_response(200)
      # A Plus sticker put on before Plus ran out stays, unlike in a whole-page save.
      assert stored.() == Map.put(home, "look", "fresh")

      wear.(%{"pattern" => "stars"}) |> json_response(200)
      assert %{"look" => "fresh", "pattern" => "stars"} = stored.()

      wear.(%{"look" => nil, "pattern" => "lines"}) |> json_response(200)
      assert stored.() == home
      assert Inkwell.Repo.aggregate(from(f in "feature_members", where: f.feature == "arrange"), :count) == 0
    end

    test "a Look or wallpaper we don't have is refused", %{conn: conn} do
      user = create_user()
      for body <- [%{"look" => "sofa"}, %{"look" => ""}, %{"pattern" => nil}, %{"look" => "fresh", "pattern" => "plaid"}, %{}] do
        assert conn |> log_in_user(user) |> put("/api/me/home/look", body) |> json_response(422)
      end
      assert Repo.get!(Inkwell.Accounts.User, user.id).profile_home == user.profile_home
    end
  end

  test "the spam checker can read what a writer put on their page" do
    home = %{"sections" => [%{"columns" => [%{"blocks" => [
      %{"type" => "note", "config" => %{"title" => "Best casino bonus", "body" => "Click now"}},
      %{"type" => "links", "config" => %{"items" => [%{"label" => "Deals", "url" => "https://spam.example"}]}},
      %{"type" => "now", "config" => %{"items" => [%{"label" => "Reading", "value" => "Middlemarch"}]}},
      %{"type" => "guestbook", "config" => %{}}
    ]}]}]}

    {texts, links} = ProfileHome.writing(home)
    assert "Best casino bonus" in texts and "Click now" in texts and "Middlemarch" in texts and "Deals" in texts
    assert links == ["https://spam.example"]
    assert ProfileHome.writing(nil) == {[], []}
  end

  test "backfill writes a home for everyone without one, once" do
    a = create_user()
    b = create_user() |> plus() |> Ecto.Changeset.change(profile_layout: "minimal") |> Repo.update!()

    assert ProfileHome.backfill() >= 2
    assert Repo.reload(a).profile_home == ProfileHome.from_legacy(a)
    assert Repo.reload(b).profile_home["width"] == "narrow"
    assert ProfileHome.backfill() == 0
  end

  describe "profile responses" do
    test "carry the home and links for banner and background, not the images", %{conn: conn} do
      png = "data:image/png;base64," <> Base.encode64(<<0x89, "PNG", 13, 10, 26, 10>> <> :binary.copy(<<0>>, 64))

      user =
        create_user()
        |> Ecto.Changeset.change(profile_banner_url: png, profile_background_url: png)
        |> Repo.update!()

      data = conn |> get("/api/users/#{user.username}") |> json_response(200) |> Map.fetch!("data")
      assert data["profile_banner_url"] =~ ~r{^/api/banners/#{user.username}\?v=}
      assert data["profile_background_url"] =~ ~r{^/api/backgrounds/#{user.username}\?v=}
      assert %{"version" => 1, "sections" => [_ | _]} = data["profile_home"]

      conn = get(build_conn(), "/api/backgrounds/#{user.username}")
      assert conn.status == 200
      assert get_resp_header(conn, "content-type") |> hd() =~ "image/png"
    end

    test "echoing the background link back doesn't overwrite the image", %{conn: conn} do
      png = "data:image/png;base64," <> Base.encode64(<<0x89, "PNG", 13, 10, 26, 10>> <> :binary.copy(<<0>>, 64))
      user = create_user() |> plus() |> Ecto.Changeset.change(profile_background_url: png) |> Repo.update!()

      conn
      |> log_in_user(user)
      |> patch("/api/me", %{"profile_background_url" => "/api/backgrounds/#{user.username}?v=1", "profile_status" => "x"})
      |> json_response(200)

      assert Repo.reload(user).profile_background_url == png
    end
  end
end
