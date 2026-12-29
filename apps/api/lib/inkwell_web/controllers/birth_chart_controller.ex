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
    json(conn, %{data: render_row(Astrology.get(conn.assigns.current_user.id))})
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
            json(conn, %{data: render_row(row)})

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

  defp render_row(nil), do: nil

  defp render_row(row) do
    %{
      chart: row.chart,
      visibility: row.visibility,
      show: row.show,
      card: Astrology.card(row),
      updated_at: row.updated_at
    }
  end
end
