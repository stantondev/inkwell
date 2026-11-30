defmodule Inkwell.Workers.GooglePlayWorker do
  @moduledoc """
  Google Play subscriptions (Plus bought in the Android app):
    * `%{"notification" => pubsub_body}` — one Real-time developer
      notification, queued by the RTDN endpoint so Google gets its 204 at once.
    * `%{}` (cron, daily) — re-read every Play subscription in case a
      notification was missed.
  """
  use Oban.Worker, queue: :default, max_attempts: 5

  alias Inkwell.Billing.GooglePlay

  @impl Oban.Worker
  def timeout(%Oban.Job{args: %{"notification" => _}}), do: :timer.minutes(1)
  def timeout(_), do: :timer.minutes(15)

  @impl Oban.Worker
  def perform(%Oban.Job{args: %{"notification" => body}}) do
    case GooglePlay.handle_notification(body) do
      {:error, :retry} -> {:error, :retry}
      _ -> :ok
    end
  end

  def perform(%Oban.Job{}), do: GooglePlay.reconcile_all()
end
