defmodule Inkwell.Workers.ReadingDigestWorker do
  @moduledoc """
  Sundays (no args): queues the weekly reading email for everyone due.
  With `user_id` + `until`: sends that person's email for the week ending
  `until`. See `Inkwell.ReadingDigest`.
  """

  # Uniqueness is set per send job in ReadingDigest.enqueue_week/1: the
  # weekly cron job has no user_id.
  use Oban.Worker, queue: :default, max_attempts: 3

  alias Inkwell.Accounts.User
  alias Inkwell.{ReadingDigest, Repo}

  @impl Oban.Worker
  def perform(%Oban.Job{args: %{"user_id" => user_id, "until" => until}}) do
    with {:ok, until, _} <- DateTime.from_iso8601(until),
         %User{} = user <- Repo.get(User, user_id) do
      case ReadingDigest.deliver(user, until) do
        {:error, reason} -> {:error, reason}
        _ -> :ok
      end
    else
      _ -> :ok
    end
  end

  def perform(%Oban.Job{}) do
    ReadingDigest.enqueue_week()
    :ok
  end
end
