defmodule Inkwell.Workers.YearPageWorker do
  @moduledoc """
  Brings New Year pages back to the people who asked (`Inkwell.YearPages`).
  Runs on December 31 and once more on January 1 in case the first run was
  missed; a page is only ever brought back once.
  """
  use Oban.Worker, queue: :default, max_attempts: 3, unique: [period: 3_600]

  alias Inkwell.YearPages

  @impl Oban.Worker
  def perform(%Oban.Job{args: %{"user_id" => user_id, "entry_id" => entry_id, "year" => year}}) do
    YearPages.bring_back(user_id, entry_id, year)
    :ok
  end

  def perform(%Oban.Job{}), do: enqueue_all(Date.utc_today())

  @doc "One job per page, a second apart."
  def enqueue_all(%Date{} = today) do
    year = YearPages.closing_year(today)

    year
    |> YearPages.due()
    |> Enum.with_index()
    |> Enum.each(fn {{user_id, entry_id}, i} ->
      %{"user_id" => user_id, "entry_id" => entry_id, "year" => year}
      |> new(schedule_in: i)
      |> Oban.insert()
    end)

    :ok
  end
end
