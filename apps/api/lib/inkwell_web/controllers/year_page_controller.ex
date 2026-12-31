defmodule InkwellWeb.YearPageController do
  @moduledoc "The signed-in member's own New Year pages (Inkwell.YearPages)."
  use InkwellWeb, :controller

  alias Inkwell.YearPages

  # GET /api/me/year-pages
  def index(conn, _params) do
    user = conn.assigns.current_user

    pages =
      for e <- YearPages.list(user.id) do
        %{
          id: e.id,
          kept: YearPages.kept_prompt?(e.writing_prompt),
          year: e.writing_prompt |> String.split("-") |> List.last() |> String.to_integer(),
          title: e.title,
          status: e.status,
          privacy: e.privacy,
          path: YearPages.path(user, e),
          written_at: e.published_at || e.inserted_at
        }
      end

    json(conn, %{data: pages})
  end
end
