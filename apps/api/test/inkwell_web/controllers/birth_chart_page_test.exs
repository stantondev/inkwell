defmodule InkwellWeb.BirthChartPageTest do
  @moduledoc """
  The chart page's switch that puts the chart card on a member's page, and the
  list of what a member has written from their chart.
  """
  use InkwellWeb.ConnCase, async: false

  alias Inkwell.{ProfileHome, Repo}
  alias Inkwell.Accounts.User

  # A made-up sky: Sun in Leo, Moon in Virgo, Aries rising.
  defp chart do
    lons = %{"sun" => 132.5, "moon" => 160.25, "mercury" => 140.0, "venus" => 100.0, "mars" => 200.0,
             "jupiter" => 95.0, "saturn" => 280.0, "uranus" => 272.0, "neptune" => 281.0, "pluto" => 222.0,
             "node" => 325.0, "lilith" => 210.0}

    %{
      "v" => 1, "has_time" => true, "house_system" => "whole", "life_path" => 3,
      "points" => Map.new(lons, fn {k, lon} -> {k, %{"lon" => lon, "retro" => false}} end),
      "asc" => 12.0, "mc" => 275.0, "cusps" => Enum.map(0..11, &(&1 * 30.0))
    }
  end

  defp as(user), do: build_conn() |> log_in_user(user)
  defp make_chart(user, extra \\ %{}), do: as(user) |> put("/api/me/birth-chart", Jason.encode!(Map.merge(%{chart: chart()}, extra))) |> json_response(200)
  defp switch(user, body), do: as(user) |> put("/api/me/birth-chart/page", Jason.encode!(body))
  defp mine(user), do: as(user) |> get("/api/me/birth-chart") |> json_response(200) |> Map.get("data")
  defp home(user), do: Repo.get!(User, user.id).profile_home
  defp card(owner, conn \\ build_conn()), do: conn |> get("/api/users/#{owner.username}") |> json_response(200) |> get_in(["meta", "birth_chart_card"])

  defp blocks(home), do: for(s <- home["sections"], c <- s["columns"], b <- c["blocks"], do: b)
  defp chart_blocks(home), do: Enum.filter(blocks(home), &(&1["type"] == "chart"))

  defp save_home(user, home),
    do: as(user) |> put("/api/me/home", Jason.encode!(%{home: home})) |> json_response(200) |> Map.get("data")

  test "turning it on while only you can see it asks who should" do
    user = create_user()
    make_chart(user)

    assert switch(user, %{on: true}) |> json_response(422) |> Map.get("code") == "choose_who"
    assert switch(user, %{on: true, visibility: "only_me"}) |> json_response(422) |> Map.get("code") == "choose_who"
    assert switch(user, %{on: true, visibility: "the world"}) |> json_response(422) |> Map.get("code") == "invalid_visibility"
    assert mine(user)["on_page"] == false
    assert card(user) == nil
  end

  test "on puts one card on the page and shows it; off takes it away and remembers who could see it" do
    user = create_user()
    make_chart(user)

    data = switch(user, %{on: true, visibility: "everyone"}) |> json_response(200) |> Map.get("data")
    assert data["on_page"] == true
    assert data["visibility"] == "everyone"
    assert [%{"id" => "b-chart"}] = chart_blocks(home(user))
    assert card(user)["sun"] == ["leo"]

    # Asking twice never makes a second card.
    switch(user, %{on: true}) |> json_response(200)
    assert length(chart_blocks(home(user))) == 1

    data = switch(user, %{on: false}) |> json_response(200) |> Map.get("data")
    assert data["on_page"] == false
    assert data["visibility"] == "everyone"
    assert chart_blocks(home(user)) == []
    # Off the page means given to nobody, whatever was chosen before.
    assert card(user) == nil

    # Back on, with no question this time.
    assert switch(user, %{on: true}) |> json_response(200) |> get_in(["data", "on_page"]) == true
    assert card(user)["moon"] == ["virgo"]
  end

  test "on a page with a side column, the card goes at the top of it" do
    user = create_user()
    make_chart(user)
    switch(user, %{on: true, visibility: "pen_pals"}) |> json_response(200)

    side =
      home(user)["sections"]
      |> Enum.flat_map(& &1["columns"])
      |> Enum.find(fn c -> Enum.any?(c["blocks"], &(&1["type"] == "chart")) end)

    assert side["span"] <= 5
    assert hd(side["blocks"])["type"] == "chart"
    refute Enum.any?(side["blocks"], &(&1["type"] in ~w[profile_card entries]))
  end

  test "on a page of full-width rows, the card gets a row of its own under the profile card" do
    user = create_user()
    make_chart(user)

    save_home(user, %{
      "sections" => [
        %{"id" => "s1", "style" => "columns", "columns" => [%{"id" => "c1", "span" => 12, "blocks" => [%{"id" => "b1", "type" => "profile_card"}]}]},
        %{"id" => "s2", "style" => "columns", "columns" => [%{"id" => "c2", "span" => 12, "blocks" => [%{"id" => "b2", "type" => "entries"}]}]}
      ]
    })

    switch(user, %{on: true, visibility: "everyone"}) |> json_response(200)
    assert Enum.map(blocks(home(user)), & &1["type"]) == ~w[profile_card chart entries]
  end

  test "on a page with a band of cards, the card joins the band" do
    user = create_user()
    make_chart(user)

    save_home(user, %{
      "sections" => [
        %{"id" => "s1", "style" => "columns", "columns" => [%{"id" => "c1", "span" => 12, "blocks" => [%{"id" => "b1", "type" => "profile_card"}]}]},
        %{"id" => "s2", "style" => "columns", "columns" => [%{"id" => "c2", "span" => 12, "blocks" => [%{"id" => "b2", "type" => "entries"}]}]},
        %{"id" => "s3", "style" => "flow", "columns" => [%{"id" => "c3", "span" => 12, "blocks" => [%{"id" => "b3", "type" => "tags"}, %{"id" => "b4", "type" => "rss"}]}]}
      ]
    })

    switch(user, %{on: true, visibility: "everyone"}) |> json_response(200)
    assert Enum.map(blocks(home(user)), & &1["type"]) == ~w[profile_card entries tags rss chart]
  end

  test "nothing else on an arranged page changes, on or off" do
    user = create_user()
    make_chart(user)

    arranged =
      save_home(user, %{
        "width" => "narrow",
        "pattern" => "stars",
        "sections" => [
          %{"id" => "top", "style" => "columns", "columns" => [%{"id" => "top-c", "span" => 12, "blocks" => [%{"id" => "card", "type" => "profile_card"}]}]},
          %{"id" => "mid", "style" => "columns", "columns" => [
            %{"id" => "mid-a", "span" => 8, "blocks" => [%{"id" => "posts", "type" => "entries", "config" => %{"limit" => 6}}]},
            %{"id" => "mid-b", "span" => 4, "blocks" => [
              %{"id" => "n1", "type" => "note", "config" => %{"title" => "Hello", "body" => "A note I wrote.", "style" => "sticky"}},
              %{"id" => "q1", "type" => "quote", "config" => %{"text" => "Keep going.", "cite" => "me"}}
            ]}
          ]}
        ],
        "stickers" => [%{"id" => "st1", "key" => "gold-star", "anchor" => "n1", "edge" => "top", "x" => 50, "y" => 0, "rotate" => 5, "scale" => 1}]
      })

    switch(user, %{on: true, visibility: "everyone"}) |> json_response(200)
    with_card = home(user)
    assert length(chart_blocks(with_card)) == 1
    assert ProfileHome.drop_block(with_card, "chart") == arranged

    switch(user, %{on: false}) |> json_response(200)
    assert ProfileHome.for_user(Repo.get!(User, user.id)) == arranged
  end

  test "a card added in Arrange my page counts as on the page, and taking the last block out of a row removes the row" do
    user = create_user()
    make_chart(user, %{visibility: "everyone"})

    save_home(user, %{
      "sections" => [
        %{"id" => "s1", "style" => "columns", "columns" => [%{"id" => "c1", "span" => 12, "blocks" => [%{"id" => "b1", "type" => "profile_card"}]}]},
        %{"id" => "s2", "style" => "columns", "columns" => [%{"id" => "c2", "span" => 12, "blocks" => [%{"id" => "mine", "type" => "chart"}]}]},
        %{"id" => "s3", "style" => "columns", "columns" => [%{"id" => "c3", "span" => 12, "blocks" => [%{"id" => "b3", "type" => "entries"}]}]}
      ]
    })

    assert mine(user)["on_page"] == true
    assert card(user)["sun"] == ["leo"]

    switch(user, %{on: false}) |> json_response(200)
    assert Enum.map(home(user)["sections"], & &1["id"]) == ~w[s1 s3]
  end

  test "there has to be a chart, and a signed-in member" do
    user = create_user()
    assert switch(user, %{on: true, visibility: "everyone"}) |> json_response(422) |> Map.get("code") == "no_chart"
    assert switch(user, %{}) |> json_response(422)
    assert build_conn() |> put("/api/me/birth-chart/page", %{on: true}) |> json_response(401)
    assert build_conn() |> get("/api/me/birth-chart/writing") |> json_response(401)
  end

  describe "what you've written about your sky" do
    defp write(user, attrs) do
      body = "<p>Some thoughts #{System.unique_integer([:positive])}</p>"

      as(user)
      |> post("/api/entries", Map.merge(%{title: "Hello", body_html: body, privacy: "private"}, attrs))
      |> json_response(201)
      |> get_in(["data", "id"])
    end

    defp written(user), do: as(user) |> get("/api/me/birth-chart/writing") |> json_response(200) |> Map.get("data")

    test "lists the member's own entries and stickies started from the chart, drafts too" do
      user = create_user()
      other = create_user()

      draft = write(user, %{status: "draft", writing_prompt: "sky-mars", title: "My drive"})
      published = write(user, %{writing_prompt: "sky-years-saturn-return", privacy: "public"})
      _ordinary = write(user, %{writing_prompt: "w-the-kitchen-table"})
      _plain = write(user, %{})
      _theirs = write(other, %{writing_prompt: "sky-mars", privacy: "public"})

      sticky =
        as(user)
        |> post("/api/stickies", %{body: "A short thought about my Moon.", privacy: "private", writing_prompt: "sky-moon"})
        |> json_response(201)
        |> get_in(["data", "id"])

      rows = written(user)
      assert Enum.map(rows, & &1["id"]) |> Enum.sort() == Enum.sort([draft, published, sticky])

      row = Enum.find(rows, &(&1["id"] == draft))
      assert row["status"] == "draft"
      assert row["prompt"] == "sky-mars"
      assert row["title"] == "My drive"
      assert row["opening"] =~ "Some thoughts"
      assert Enum.find(rows, &(&1["id"] == sticky))["kind"] == "sticky"

      assert written(other) |> length() == 1
    end

    test "nobody can list entries by a chart prompt" do
      user = create_user()
      id = write(user, %{writing_prompt: "sky-mars", privacy: "public"})
      elsewhere = write(create_user(), %{privacy: "public"})

      # The filter is ignored, so this is plain Explore, not a list of chart entries.
      listed = build_conn() |> get("/api/explore", %{prompt: "sky-mars"}) |> json_response(200)
      assert listed["pagination"]["prompt"] == nil
      assert elsewhere in Enum.map(listed["data"], & &1["id"])
      assert id in Enum.map(listed["data"], & &1["id"])

      assert build_conn() |> get("/api/writing-prompts/sky-mars") |> json_response(404)
    end
  end
end
