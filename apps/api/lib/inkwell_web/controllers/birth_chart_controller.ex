defmodule InkwellWeb.BirthChartController do
  @moduledoc """
  The signed-in member's birth chart (Inkwell.Astrology). The browser works the
  chart out and sends positions only; there is no field here for a birth date,
  time or place.
  """
  use InkwellWeb, :controller

  alias Inkwell.Astrology

  @max_bytes 8_000

  # GET /api/me/birth-chart
  def show(conn, _params) do
    user = conn.assigns.current_user
    json(conn, %{data: render_row(Astrology.get(user.id), user)})
  end

  # PUT /api/me/birth-chart  {chart?, visibility?, show?}
  def update(conn, params) do
    user = conn.assigns.current_user
    params = Map.take(params, ~w[chart visibility show])

    cond do
      byte_size(Jason.encode!(params)) > @max_bytes ->
        conn |> put_status(:request_entity_too_large) |> json(%{error: "That chart is too big to save."})

      true ->
        case Astrology.save(user, params) do
          {:ok, row} ->
            json(conn, %{data: render_row(row, user)})

          {:error, :no_chart} ->
            conn |> put_status(:unprocessable_entity) |> json(%{error: "Make your chart first.", code: "no_chart"})

          {:error, :invalid_visibility} ->
            conn |> put_status(:unprocessable_entity) |> json(%{error: "Choose who can see your card.", code: "invalid_visibility"})

          {:error, _} ->
            conn |> put_status(:unprocessable_entity) |> json(%{error: "That isn't a chart Inkwell can keep.", code: "invalid_chart"})
        end
    end
  end

  # DELETE /api/me/birth-chart
  def delete(conn, _params) do
    Astrology.delete(conn.assigns.current_user)
    json(conn, %{data: nil})
  end

  # PUT /api/me/birth-chart/page  {on: true | false, visibility?}
  #
  # Puts the chart card on the member's page or takes it off. The page is
  # edited here, as it is stored now, so nothing else on it can be lost.
  def page(conn, %{"on" => on} = params) when is_boolean(on) do
    user = conn.assigns.current_user

    case Astrology.set_on_page(user, on, params["visibility"]) do
      {:ok, row} ->
        json(conn, %{data: render_row(row, user)})

      {:error, :no_chart} ->
        conn |> put_status(:unprocessable_entity) |> json(%{error: "Make your chart first.", code: "no_chart"})

      {:error, :choose_who} ->
        conn |> put_status(:unprocessable_entity) |> json(%{error: "Choose who can see it first.", code: "choose_who"})

      {:error, _} ->
        conn |> put_status(:unprocessable_entity) |> json(%{error: "Choose who can see your card.", code: "invalid_visibility"})
    end
  end

  def page(conn, _params) do
    conn |> put_status(:unprocessable_entity) |> json(%{error: "Send {\"on\": true} or {\"on\": false}."})
  end

  # GET /api/me/birth-chart/writing
  #
  # What the member has written from their chart (entries and stickies whose
  # writing prompt is one of the chart's), drafts included. Theirs alone.
  def writing(conn, _params) do
    user = conn.assigns.current_user

    rows =
      for e <- Astrology.writing(user.id) do
        %{
          id: e.id,
          kind: e.kind,
          title: e.title,
          opening: opening(e.body_html),
          slug: e.slug,
          status: e.status,
          privacy: e.privacy,
          prompt: e.writing_prompt,
          published_at: e.published_at,
          updated_at: e.updated_at
        }
      end

    json(conn, %{data: rows})
  end

  defp opening(html) when is_binary(html) do
    html
    |> String.replace(~r/<(br|\/p|\/h[1-6]|\/li|\/blockquote|\/figcaption)[^>]*>/i, " ")
    |> String.replace(~r/<[^>]+>/, "")
    |> InkwellWeb.FederationController.decode_html_entities()
    |> String.replace(~r/\s+/u, " ")
    |> String.trim()
    |> String.slice(0, 160)
  end

  defp opening(_), do: ""

  defp render_row(nil, _user), do: nil

  defp render_row(row, user) do
    # The page may have changed in this request: read it fresh.
    owner = Inkwell.Repo.get(Inkwell.Accounts.User, user.id) || user

    %{
      chart: row.chart,
      visibility: row.visibility,
      show: row.show,
      card: Astrology.card(row),
      on_page: Astrology.on_page?(owner),
      updated_at: row.updated_at
    }
  end
end
