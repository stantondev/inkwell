defmodule InkwellWeb.SetupInterestsTest do
  @moduledoc """
  Setup (/welcome) saves what a new member is into, what they came for and
  the furthest screen they reached; the people screen puts writers who share
  an interest first; Admin → Growth shows where people stop.
  """
  use InkwellWeb.ConnCase, async: false

  alias Inkwell.{Accounts, Interests}

  defp as(user), do: build_conn() |> log_in_user(user)

  defp save(user, settings) do
    as(user) |> patch("/api/me", %{"settings" => settings}) |> json_response(200)
    Accounts.get_user!(user.id).settings
  end

  defp publish(user, attrs) do
    {:ok, entry} =
      Inkwell.Journals.create_entry(
        Map.merge(
          %{"user_id" => user.id, "title" => "An entry", "body_html" => "<p>words #{System.unique_integer()}</p>", "privacy" => "public"},
          attrs
        )
      )

    entry
  end

  defp writers(user, query) do
    as(user) |> get("/api/discover/writers#{query}") |> json_response(200) |> Map.fetch!("data")
  end

  test "only known interests, reasons and screens are kept" do
    user = create_user()

    settings =
      save(user, %{
        "interests" => ["books", "music", "books", "not-a-thing", 7],
        "here_for" => ["penpals", "world-domination"],
        "onboarding_step" => "rules"
      })

    assert settings["interests"] == ["books", "music"]
    assert settings["here_for"] == ["penpals"]
    assert settings["onboarding_step"] == "rules"

    settings = save(user, %{"interests" => "books", "onboarding_step" => "<script>"})
    assert settings["interests"] == []
    refute Map.has_key?(settings, "onboarding_step")
    # An unrelated save leaves them alone.
    assert save(user, %{"notification_sounds_muted" => true})["here_for"] == ["penpals"]
  end

  test "at most twelve interests" do
    user = create_user()
    assert length(save(user, %{"interests" => Interests.ids()})["interests"]) == 12
  end

  test "writers who share an interest come first, with the reason" do
    reader = create_user()
    busy = create_user()
    for _ <- 1..4, do: publish(busy, %{"category" => "tech"})

    bookish = create_user()
    publish(bookish, %{"category" => "books"})

    tagger = create_user()
    publish(tagger, %{"tags" => ["Photography", "walks"]})

    picked = create_user()
    publish(picked, %{})
    save(picked, %{"interests" => ["letters"]})

    # Picked the same thing but has written nothing: suggested, not moved up.
    silent = create_user()
    save(silent, %{"interests" => ["letters", "books"]})

    plain = writers(reader, "")
    assert hd(plain)["username"] == busy.username
    assert Enum.all?(plain, &(&1["shared"] == []))

    ranked = writers(reader, "?interests=books,photos,letters")
    names = Enum.map(ranked, & &1["username"])
    assert Enum.find_index(names, &(&1 == bookish.username)) < Enum.find_index(names, &(&1 == busy.username))
    assert Enum.find_index(names, &(&1 == tagger.username)) < Enum.find_index(names, &(&1 == busy.username))

    by = Map.new(ranked, &{&1["username"], &1})
    assert [%{"id" => "books", "label" => "Books", "how" => "writes"}] = by[bookish.username]["shared"]
    assert [%{"id" => "photos", "how" => "writes"}] = by[tagger.username]["shared"]
    assert [%{"id" => "letters", "how" => "picked"}] = by[picked.username]["shared"]
    assert by[busy.username]["shared"] == []
    assert by[busy.username]["new_here"] == true
    # Writing about it comes ahead of only having picked it.
    assert Enum.find_index(names, &(&1 == bookish.username)) < Enum.find_index(names, &(&1 == picked.username))
    assert Enum.find_index(names, &(&1 == busy.username)) < Enum.find_index(names, &(&1 == silent.username))
  end

  test "saved interests are used when none are sent, private entries never count, and limit trims" do
    reader = create_user()
    save(reader, %{"interests" => ["poetry"]})

    poet = create_user()
    publish(poet, %{"category" => "poetry"})
    secret = create_user()
    publish(secret, %{"category" => "poetry", "privacy" => "private"})
    publish(secret, %{})
    other = create_user()
    for _ <- 1..3, do: publish(other, %{})

    ranked = writers(reader, "")
    assert hd(ranked)["username"] == poet.username
    assert Enum.find(ranked, &(&1["username"] == secret.username))["shared"] == []
    assert length(writers(reader, "?limit=2")) == 2
    assert length(writers(reader, "?limit=banana")) == 3
  end

  test "the growth report says how far people got through setup" do
    a = create_user()
    b = create_user()
    c = create_user()
    _old_flow = create_user()
    save(a, %{"onboarding_step" => "name"})
    save(b, %{"onboarding_step" => "rules"})
    save(c, %{"onboarding_step" => "home", "onboarded" => true})

    report = Inkwell.Growth.report(30)
    assert report.setup.people == 3
    steps = Map.new(report.setup.steps, &{&1.step, &1})
    assert steps["arrive"].reached == 3
    assert steps["name"] == %{step: "name", label: "Name", reached: 3, stopped: 1}
    assert steps["rules"].reached == 2
    assert steps["rules"].stopped == 1
    assert steps["home"].reached == 1
    assert steps["home"].stopped == 0

    recent = Map.new(report.recent, &{&1.username, &1})
    assert recent[b.username].setup_step == "House rules"
    assert recent[a.username].setup_step == "Name"
  end
end
