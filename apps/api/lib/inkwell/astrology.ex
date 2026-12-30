defmodule Inkwell.Astrology do
  @moduledoc """
  Birth charts. The chart is worked out in the member's browser from their
  birth date, time and place; only the result (where each planet sits in the
  zodiac) reaches Inkwell. Nothing here ever holds a birth date, time or place.

  The owner gets the whole chart back. Everyone else gets, at most, a **card**:
  the signs the owner chose to show, never degrees or houses (a full set of
  exact positions can be worked back to a birth date).
  """
  import Ecto.Query

  alias Inkwell.{ProfileHome, Repo, Social}
  alias Inkwell.Accounts.User
  alias Inkwell.Astrology.Chart
  alias Inkwell.Journals.Entry

  @signs ~w[aries taurus gemini cancer leo virgo libra scorpio sagittarius capricorn aquarius pisces]
  @planets ~w[sun moon mercury venus mars jupiter saturn uranus neptune pluto]
  # Chiron is missing for births outside the years its table covers.
  @points @planets ++ ~w[node lilith]
  @optional_points ~w[chiron]
  @elements ~w[fire earth air water]
  @life_paths [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 22, 33]
  @card_parts ~w[sun moon rising element life_path planets]
  @default_show ~w[sun moon rising element life_path]
  @visibilities ~w[only_me pen_pals everyone]

  def card_parts, do: @card_parts
  def default_show, do: @default_show

  def get(user_id), do: Repo.get_by(Chart, user_id: user_id)

  @doc """
  Saves a chart and/or its card settings. `chart` may be left out to change
  only who sees the card and what it shows.
  """
  def save(%User{id: user_id}, params) do
    existing = get(user_id)

    with {:ok, chart} <- chart_from(params, existing),
         {:ok, visibility} <- visibility_from(params, existing) do
      show = show_from(params, existing)

      (existing || %Chart{})
      |> Chart.changeset(%{user_id: user_id, chart: chart, visibility: visibility, show: show})
      |> Repo.insert_or_update()
    end
  end

  def delete(%User{id: user_id} = user) do
    from(c in Chart, where: c.user_id == ^user_id) |> Repo.delete_all()
    # The card goes with the chart, so its place on the page goes too.
    put_on_page(user, false)
    :ok
  end

  # ── On the member's page ──

  @doc "Whether the member's page has the chart card on it (the `chart` block of Inkwell.ProfileHome)."
  def on_page?(%User{} = user), do: ProfileHome.has_block?(ProfileHome.for_user(user), "chart")

  @doc """
  Puts the chart card on the member's page, or takes it off. Turning it on
  needs someone to show it to: pass `visibility`, or have one saved already
  that isn't "only_me" (`{:error, :choose_who}` otherwise). Turning it off
  leaves who-may-see as it was, so turning it on again doesn't ask twice.
  """
  def set_on_page(%User{} = user, on?, visibility \\ nil) do
    row = get(user.id)
    wanted = visibility || (row && row.visibility)

    cond do
      row == nil -> {:error, :no_chart}
      not on? -> put_on_page(user, false) && {:ok, row}
      wanted not in @visibilities -> {:error, :invalid_visibility}
      wanted == "only_me" -> {:error, :choose_who}
      true ->
        with {:ok, row} <- row |> Chart.changeset(%{visibility: wanted}) |> Repo.update() do
          put_on_page(user, true)
          {:ok, row}
        end
    end
  end

  # Works on the page as stored at this moment, under a row lock, so the rest
  # of a member's arrangement is never replaced by an older copy.
  defp put_on_page(%User{id: user_id}, on?) do
    Repo.transaction(fn ->
      case Repo.one(from(u in User, where: u.id == ^user_id, lock: "FOR UPDATE")) do
        nil ->
          :ok

        user ->
          home = ProfileHome.for_user(user)
          changed = if on?, do: ProfileHome.put_block(home, "chart"), else: ProfileHome.drop_block(home, "chart")

          if changed != home do
            {:ok, clean} = ProfileHome.normalize(changed)
            user |> User.home_changeset(clean) |> Repo.update!()
          end

          :ok
      end
    end)

    true
  end

  # ── What the member wrote from their chart ──

  @sky_prompt "sky-"

  @doc "The prefix of the writing-prompt ids the chart page hands the editor (`entries.writing_prompt`)."
  def sky_prompt_prefix, do: @sky_prompt

  @doc """
  Whether a writing-prompt id is one of the chart's. These mark an entry for
  its writer only: they are never a way for anyone else to list entries.
  """
  def sky_prompt?(id), do: is_binary(id) and String.starts_with?(id, @sky_prompt)

  @doc "The member's own entries and stickies started from their chart, drafts included, newest first."
  def writing(user_id, limit \\ 60) do
    from(e in Entry,
      where: e.user_id == ^user_id and like(e.writing_prompt, "sky-%") and e.status in [:draft, :published],
      order_by: [desc: e.updated_at],
      limit: ^limit
    )
    |> Repo.all()
  end

  defp chart_from(%{"chart" => chart}, _existing), do: normalize(chart)
  defp chart_from(_params, %Chart{chart: chart}), do: {:ok, chart}
  defp chart_from(_params, nil), do: {:error, :no_chart}

  defp visibility_from(%{"visibility" => v}, _) when v in @visibilities, do: {:ok, v}
  defp visibility_from(%{"visibility" => _}, _), do: {:error, :invalid_visibility}
  defp visibility_from(_, %Chart{visibility: v}), do: {:ok, v}
  defp visibility_from(_, nil), do: {:ok, "only_me"}

  defp show_from(%{"show" => show}, _) when is_list(show),
    do: Enum.filter(@card_parts, &(&1 in show))

  defp show_from(_, %Chart{show: show}), do: show
  defp show_from(_, nil), do: @default_show

  # ── Cleaning what the browser sends ──

  @doc "Keeps only what a chart may hold. `{:error, :invalid_chart}` for anything else."
  def normalize(%{"points" => points} = chart) when is_map(points) do
    has_time = chart["has_time"] == true

    with {:ok, clean_points} <- clean_points(points),
         {:ok, life_path} <- clean_life_path(chart["life_path"]),
         {:ok, angles} <- clean_angles(chart, has_time) do
      base = %{
        "v" => 1,
        "has_time" => has_time,
        "house_system" => if(chart["house_system"] == "placidus" and angles != %{}, do: "placidus", else: "whole"),
        "points" => clean_points,
        "life_path" => life_path
      }

      {:ok, base |> Map.merge(angles) |> put_either(chart["either"], has_time)}
    end
  end

  def normalize(_), do: {:error, :invalid_chart}

  defp clean_points(points) do
    Enum.reduce_while(@points ++ @optional_points, {:ok, %{}}, fn key, {:ok, acc} ->
      case points[key] do
        %{"lon" => lon} = p when is_number(lon) and lon >= 0 and lon < 360 ->
          {:cont, {:ok, Map.put(acc, key, %{"lon" => round4(lon), "retro" => p["retro"] == true})}}

        nil when key in @optional_points ->
          {:cont, {:ok, acc}}

        _ ->
          {:halt, {:error, :invalid_chart}}
      end
    end)
  end

  defp clean_life_path(n) when n in @life_paths, do: {:ok, n}
  defp clean_life_path(_), do: {:error, :invalid_chart}

  # The rising sign, midheaven and houses come as a set, and only with a birth time.
  defp clean_angles(%{"asc" => asc, "mc" => mc, "cusps" => cusps}, true)
       when is_number(asc) and is_number(mc) and is_list(cusps) do
    if degree?(asc) and degree?(mc) and length(cusps) == 12 and Enum.all?(cusps, &degree?/1) do
      {:ok, %{"asc" => round4(asc), "mc" => round4(mc), "cusps" => Enum.map(cusps, &round4/1)}}
    else
      {:error, :invalid_chart}
    end
  end

  defp clean_angles(_chart, _has_time), do: {:ok, %{}}

  defp put_either(chart, %{} = either, false) do
    clean =
      for key <- ~w[sun moon], [a, b] <- [either[key]], a in 0..11, b in 0..11, a != b, into: %{} do
        {key, [a, b]}
      end

    if clean == %{}, do: chart, else: Map.put(chart, "either", clean)
  end

  defp put_either(chart, _either, _has_time), do: chart

  defp degree?(x), do: is_number(x) and x >= 0 and x < 360
  defp round4(x), do: Float.round(x / 1, 4)

  # ── What other people may see ──

  @doc """
  The card for `viewer` (a `%User{}` or nil) looking at `owner`'s profile, or
  nil when they may not see one: no chart, not shared with them, or the viewer
  has turned astrology off on other people's pages.
  """
  def card_for(%User{} = owner, viewer) do
    with %Chart{} = row <- get(owner.id),
         true <- may_see?(row, owner, viewer) do
      card(row)
    else
      _ -> nil
    end
  end

  defp may_see?(_row, %User{id: id}, %User{id: id}), do: true

  defp may_see?(row, owner, viewer) do
    allowed =
      cond do
        hides_astrology?(viewer) -> false
        row.visibility == "everyone" -> true
        row.visibility == "pen_pals" and match?(%User{}, viewer) ->
          Social.is_friend?(viewer.id, owner.id) or Social.is_friend?(owner.id, viewer.id)
        true -> false
      end

    # A card that isn't on the page isn't given out either, whatever was chosen.
    allowed and on_page?(owner)
  end

  defp hides_astrology?(%User{settings: %{"hide_astrology" => true}}), do: true
  defp hides_astrology?(_), do: false

  @doc "The card itself: sign names and numbers only, for the parts the owner chose."
  def card(%Chart{chart: chart, show: show, visibility: visibility}) do
    points = chart["points"]
    either = chart["either"] || %{}
    shown = fn part -> part in show end

    %{visibility: visibility}
    |> put_if(shown.("sun"), :sun, signs_for("sun", points, either))
    |> put_if(shown.("moon"), :moon, signs_for("moon", points, either))
    |> put_if(shown.("rising"), :rising, if(is_number(chart["asc"]), do: [sign(chart["asc"])]))
    |> put_if(shown.("element"), :element, dominant_element(chart))
    |> put_if(shown.("life_path"), :life_path, chart["life_path"])
    |> put_if(shown.("planets"), :planets,
      for(key <- @planets -- ~w[sun moon], do: %{planet: key, sign: sign(points[key]["lon"])})
    )
  end

  defp put_if(map, true, key, value) when not is_nil(value), do: Map.put(map, key, value)
  defp put_if(map, _, _key, _value), do: map

  # One sign, or the two it could be when there's no birth time.
  defp signs_for(key, points, either) do
    case either[key] do
      [a, b] -> [Enum.at(@signs, a), Enum.at(@signs, b)]
      _ -> [sign(points[key]["lon"])]
    end
  end

  def sign(lon) when is_number(lon), do: Enum.at(@signs, rem(trunc(lon / 30), 12))

  # Same weights as the chart page (lib/astro/chart.ts balanceOf): Sun, Moon
  # and rising sign count double, the Midheaven once. nil when two elements tie.
  defp dominant_element(chart) do
    either = chart["either"] || %{}

    weights =
      for key <- @planets, not Map.has_key?(either, key) do
        {chart["points"][key]["lon"], if(key in ~w[sun moon], do: 2, else: 1)}
      end

    weights = if is_number(chart["asc"]), do: [{chart["asc"], 2} | weights], else: weights
    weights = if is_number(chart["mc"]), do: [{chart["mc"], 1} | weights], else: weights

    totals =
      Enum.reduce(weights, %{}, fn {lon, w}, acc ->
        Map.update(acc, Enum.at(@elements, rem(trunc(lon / 30), 4)), w, &(&1 + w))
      end)

    case Enum.sort_by(totals, fn {_, n} -> -n end) do
      [{top, a}, {_, b} | _] when a > b -> top
      [{top, _}] -> top
      _ -> nil
    end
  end
end
