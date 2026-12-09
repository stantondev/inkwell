defmodule Inkwell.Workers.AppStoreWorker do
  @moduledoc """
  Daily (cron): ask Apple about every App Store subscription (Plus bought in
  the iPhone app), in case a notification was missed. Does nothing until an
  App Store Server API key is configured.
  """
  use Oban.Worker, queue: :default, max_attempts: 3

  @impl Oban.Worker
  def timeout(_), do: :timer.minutes(15)

  @impl Oban.Worker
  def perform(%Oban.Job{}), do: Inkwell.Billing.AppStore.reconcile_all()
end
