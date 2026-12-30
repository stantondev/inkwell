defmodule InkwellWeb.BirthChartTest do
  @moduledoc "Birth charts: what is kept, and who sees which part of it."
  use InkwellWeb.ConnCase, async: false

  alias Inkwell.{Astrology, Repo, Social}

  @planets ~w[sun moon mercury venus mars jupiter saturn uranus neptune pluto]

  # Sun in Leo, Moon in Virgo, Aries rising.
  defp chart(extra \\ %{}) do
    lons = %{"sun" => 132.5, "moon" => 160.25, "mercury" => 140.0, "venus" => 100.0, "mars" => 200.0,
             "jupiter" => 95.0, "saturn" => 280.0, "uranus" => 272.0, "neptune" => 281.0, "pluto" => 222.0,
             "node" => 325.0, "lilith" => 210.0, "chiron" => 105.0}

    Map.merge(
      %{
        "v" => 1, "has_time" => true, "house_system" => "whole", "life_path" => 3,
        "points" => Map.new(lons, fn {k, lon} -> {k, %{"lon" => lon, "retro" => k == "saturn"}} end),
        "asc" => 12.0, "mc" => 275.0, "cusps" => Enum.map(0..11, &(&1 * 30.0))
      },
      extra
    )
  end

  defp save(user, body), do: build_conn() |> log_in_user(user) |> put("/api/me/birth-chart", Jason.encode!(body))
  defp mine(user), do: build_conn() |> log_in_user(user) |> get("/api/me/birth-chart") |> json_response(200) |> Map.get("data")

  # Others only ever get a card that is on the owner's page.
  defp on_page(user, body \\ %{on: true}),
    do: build_conn() |> log_in_user(user) |> put("/api/me/birth-chart/page", Jason.encode!(body)) |> json_response(200)

  defp profile(owner, viewer) do
    conn = if viewer, do: build_conn() |> log_in_user(viewer), else: build_conn()
    conn |> get("/api/users/#{owner.username}") |> json_response(200) |> get_in(["meta", "birth_chart_card"])
  end

  defp pen_pals(a, b) do
    {:ok, _} = Social.follow(a.id, b.id)
    {:ok, _} = Social.accept_follow(a.id, b.id)
  end

  test "saving a chart keeps positions and nothing else" do
    user = create_user()

    body = %{chart: chart(%{"birth_date" => "1989-08-04", "birth_place" => "Indianapolis", "latitude" => 39.7, "name" => "x"})}
    data = save(user, body) |> json_response(200) |> Map.get("data")

    assert data["visibility"] == "only_me"
    assert data["show"] == ~w[sun moon rising element life_path]
    assert Map.keys(data["chart"]) |> Enum.sort() == ~w[asc cusps has_time house_system life_path mc points v]
    assert data["chart"]["points"]["saturn"] == %{"lon" => 280.0, "retro" => true}

    stored = Repo.get_by!(Astrology.Chart, user_id: user.id)
    refute inspect(stored.chart) =~ "1989"
    refute inspect(stored.chart) =~ "Indianapolis"
    refute inspect(stored.chart) =~ "39.7"
    assert mine(user)["chart"] == data["chart"]
  end

  test "a chart that isn't one is refused" do
    user = create_user()
    assert save(user, %{chart: %{"points" => %{}}}) |> json_response(422) |> Map.get("code") == "invalid_chart"
    assert save(user, %{chart: put_in(chart(), ["points", "sun", "lon"], 400)}) |> json_response(422)
    assert save(user, %{chart: Map.put(chart(), "life_path", 10)}) |> json_response(422)
    assert save(user, %{chart: Map.put(chart(), "cusps", [1, 2, 3])}) |> json_response(422)
    assert save(user, %{visibility: "everyone"}) |> json_response(422) |> Map.get("code") == "no_chart"
    assert mine(user) == nil
  end

  test "without a birth time there is no rising sign, and an unsure Moon shows both signs" do
    user = create_user()
    body = chart(%{"has_time" => false, "either" => %{"moon" => [4, 5], "sun" => [1, 1], "mars" => [1, 2]}})

    data = save(user, %{chart: body, visibility: "everyone"}) |> json_response(200) |> Map.get("data")
    refute Map.has_key?(data["chart"], "asc")
    refute Map.has_key?(data["chart"], "cusps")
    assert data["chart"]["either"] == %{"moon" => [4, 5]}
    assert data["card"]["moon"] == ["leo", "virgo"]
    refute Map.has_key?(data["card"], "rising")
  end

  test "the card is private until shared, then goes to pen pals or everyone" do
    owner = create_user()
    pal = create_user()
    stranger = create_user()
    pen_pals(pal, owner)
    save(owner, %{chart: chart()}) |> json_response(200)

    assert profile(owner, owner)["sun"] == ["leo"]
    assert profile(owner, pal) == nil
    assert profile(owner, stranger) == nil
    assert profile(owner, nil) == nil

    save(owner, %{visibility: "pen_pals"}) |> json_response(200)
    assert profile(owner, pal) == nil
    on_page(owner)
    assert profile(owner, pal)["rising"] == ["aries"]
    assert profile(owner, stranger) == nil
    assert profile(owner, nil) == nil

    save(owner, %{visibility: "everyone"}) |> json_response(200)
    assert profile(owner, stranger)["moon"] == ["virgo"]
    assert profile(owner, nil)["life_path"] == 3
  end

  test "the card never carries degrees or houses, and shows only the chosen parts" do
    owner = create_user()
    save(owner, %{chart: chart(), visibility: "everyone", show: ~w[sun planets nonsense]}) |> json_response(200)
    on_page(owner)

    card = profile(owner, nil)
    assert Map.keys(card) |> Enum.sort() == ~w[planets sun visibility]
    assert length(card["planets"]) == 8
    assert %{"planet" => "mercury", "sign" => "leo"} in card["planets"]
    text = Jason.encode!(card)
    for hidden <- ~w[lon cusps asc mc 132 160 280], do: refute(text =~ hidden)
    assert Enum.all?(card["planets"], &(&1["planet"] in @planets))
  end

  test "a reader who hides astrology sees no cards but their own" do
    owner = create_user()
    reader = create_user()
    save(owner, %{chart: chart(), visibility: "everyone"}) |> json_response(200)
    save(reader, %{chart: chart(), visibility: "everyone"}) |> json_response(200)
    on_page(owner)
    on_page(reader)

    build_conn() |> log_in_user(reader) |> patch("/api/me", Jason.encode!(%{settings: %{hide_astrology: true}})) |> json_response(200)

    assert profile(owner, reader) == nil
    assert profile(reader, reader)["sun"] == ["leo"]
    assert profile(owner, nil)["sun"] == ["leo"]
  end

  test "deleting the chart removes it and its card, and deleting the account takes the chart with it" do
    owner = create_user()
    save(owner, %{chart: chart(), visibility: "everyone"}) |> json_response(200)
    on_page(owner)
    assert profile(owner, nil)["sun"] == ["leo"]

    build_conn() |> log_in_user(owner) |> delete("/api/me/birth-chart") |> json_response(200)
    assert mine(owner) == nil
    assert profile(owner, nil) == nil
    refute Inkwell.ProfileHome.has_block?(Repo.get!(Inkwell.Accounts.User, owner.id).profile_home, "chart")

    save(owner, %{chart: chart()}) |> json_response(200)
    Repo.delete!(Repo.get!(Inkwell.Accounts.User, owner.id))
    assert Repo.aggregate(Astrology.Chart, :count) == 0
  end

  test "signed out, there is nothing to read or save" do
    assert build_conn() |> get("/api/me/birth-chart") |> json_response(401)
    assert build_conn() |> put("/api/me/birth-chart", %{chart: chart()}) |> json_response(401)
  end
end
