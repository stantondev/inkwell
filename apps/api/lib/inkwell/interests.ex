defmodule Inkwell.Interests do
  @moduledoc """
  What a new member says they're into, and what they came for, picked during
  setup (`/welcome`). Kept in `users.settings` as `"interests"` and
  `"here_for"` (lists of the ids below).

  Used to put writers who share an interest first on the "people to meet"
  screen, to choose a first-page prompt, and to point a newcomer at the
  parts of Inkwell they'd care about. The setup screen says so.

  **The ids must match `apps/web/src/lib/onboarding.ts`.** Never rename one:
  they are stored on accounts.
  """

  import Ecto.Query
  alias Inkwell.Repo
  alias Inkwell.Journals.Entry

  # `categories` are entry categories; `tags` are lowercase entry tags. A writer
  # "writes about" an interest when a public entry of theirs has one of either.
  @interests [
    %{id: "diary", label: "Keeping a diary", categories: ~w(personal), tags: ~w(diary journal journaling)},
    %{id: "poetry", label: "Poetry", categories: ~w(poetry), tags: ~w(poetry poem poems)},
    %{id: "fiction", label: "Stories and fiction", categories: ~w(fiction creative_writing), tags: ~w(fiction story stories writing)},
    %{id: "books", label: "Books", categories: ~w(books), tags: ~w(books reading bookstodon)},
    %{id: "music", label: "Music", categories: ~w(music), tags: ~w(music nowplaying)},
    %{id: "film", label: "Film and TV", categories: ~w(film_tv), tags: ~w(film movies tv television cinema)},
    %{id: "photos", label: "Photography", categories: [], tags: ~w(photography photo photos)},
    %{id: "art", label: "Art and drawing", categories: [], tags: ~w(art drawing painting illustration sketch)},
    %{id: "travel", label: "Travel", categories: ~w(travel), tags: ~w(travel)},
    %{id: "food", label: "Food and cooking", categories: ~w(food), tags: ~w(food cooking recipe recipes baking)},
    %{id: "games", label: "Games", categories: [], tags: ~w(games gaming videogames ttrpg)},
    %{id: "tech", label: "Tech and the web", categories: ~w(tech), tags: ~w(tech technology programming web indieweb)},
    %{id: "nature", label: "Nature and gardening", categories: [], tags: ~w(nature garden gardening hiking birds)},
    %{id: "ideas", label: "Big questions", categories: ~w(philosophy spirituality), tags: ~w(philosophy)},
    %{id: "stars", label: "Astrology", categories: ~w(spirituality), tags: ~w(astrology tarot horoscope)},
    %{id: "letters", label: "Letters and pen pals", categories: [], tags: ~w(letters penpals penpal snailmail)},
    %{id: "oldweb", label: "The old internet", categories: [], tags: ~w(oldweb nostalgia smallweb indieweb)},
    %{id: "news", label: "News and ideas", categories: ~w(news_politics), tags: ~w(news politics)},
    %{id: "family", label: "Family and home", categories: ~w(parenting relationships), tags: ~w(family parenting home)},
    %{id: "wellbeing", label: "Health and wellbeing", categories: ~w(health), tags: ~w(health mentalhealth wellbeing)},
    %{id: "humor", label: "Humor", categories: ~w(humor), tags: ~w(humor humour funny)}
  ]

  @ids Enum.map(@interests, & &1.id)
  @here_for ~w(diary readers penpals page moving looking)
  # The screens of setup, in order. `settings["onboarding_step"]` holds the
  # furthest one a member has reached, so Admin can see where people stop.
  @steps ~w(arrive name interests face walls rules page people lamps home)
  @max 12

  def all, do: @interests
  def ids, do: @ids
  def here_for_ids, do: @here_for
  def steps, do: @steps

  @doc "Only known ids, no repeats, at most #{@max}. Anything else is dropped."
  def clean(list) when is_list(list) do
    list |> Enum.filter(&(&1 in @ids)) |> Enum.uniq() |> Enum.take(@max)
  end

  def clean(_), do: []

  def clean_here_for(list) when is_list(list) do
    list |> Enum.filter(&(&1 in @here_for)) |> Enum.uniq()
  end

  def clean_here_for(_), do: []

  def step?(step), do: step in @steps

  @doc "The ids in a comma-separated query parameter."
  def parse(param) when is_binary(param), do: param |> String.split(",", trim: true) |> clean()
  def parse(_), do: []

  @doc "A member's saved interests."
  def of(%{settings: %{"interests" => list}}), do: clean(list)
  def of(_), do: []

  def label(id) do
    case Enum.find(@interests, &(&1.id == id)) do
      nil -> nil
      i -> i.label
    end
  end

  @doc """
  Puts suggested writers who share one of `mine` first (those who write
  about it ahead of those who only picked it), keeping the order they came
  in otherwise. Each result gains `:shared`: up to three
  `%{id, label, how}` where `how` is `"writes"` (a public entry of theirs is
  about it) or `"picked"` (they chose it too).

  `results` are `Accounts.list_suggested_users/3` rows (`%{user: user, …}`).
  """
  def rank(results, []), do: Enum.map(results, &Map.put(&1, :shared, []))

  def rank(results, mine) do
    about = writes_about(Enum.map(results, & &1.user.id))

    results
    |> Enum.map(fn r ->
      wrote = Map.get(about, r.user.id, MapSet.new())
      picked = MapSet.new(of(r.user))

      shared =
        mine
        |> Enum.flat_map(fn id ->
          cond do
            MapSet.member?(wrote, id) -> [%{id: id, label: label(id), how: "writes"}]
            MapSet.member?(picked, id) -> [%{id: id, label: label(id), how: "picked"}]
            true -> []
          end
        end)

      # Writing about it counts double a shared pick, and someone with
      # nothing to read yet isn't moved up at all: following them would
      # leave a newcomer's Feed empty.
      score =
        if Map.get(r, :entry_count, 0) > 0,
          do: Enum.reduce(shared, 0, fn s, n -> n + if(s.how == "writes", do: 2, else: 1) end),
          else: 0

      r |> Map.put(:shared, Enum.take(shared, 3)) |> Map.put(:shared_score, score)
    end)
    |> Enum.with_index()
    |> Enum.sort_by(fn {r, i} -> {-r.shared_score, i} end)
    |> Enum.map(fn {r, _} -> Map.delete(r, :shared_score) end)
  end

  # user id => the interests their public entries are about.
  defp writes_about([]), do: %{}

  defp writes_about(user_ids) do
    from(e in Entry,
      where: e.user_id in ^user_ids and e.status == :published and e.privacy == :public,
      select: {e.user_id, e.category, e.tags}
    )
    |> Repo.all()
    |> Enum.reduce(%{}, fn {uid, category, tags}, acc ->
      category = category && to_string(category)
      tags = (tags || []) |> Enum.map(&String.downcase/1) |> MapSet.new()

      hits =
        for i <- @interests,
            category in i.categories or Enum.any?(i.tags, &MapSet.member?(tags, &1)),
            do: i.id

      Map.update(acc, uid, MapSet.new(hits), &MapSet.union(&1, MapSet.new(hits)))
    end)
  end
end
