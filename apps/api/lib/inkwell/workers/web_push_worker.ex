defmodule Inkwell.Workers.WebPushWorker do
  @moduledoc """
  Oban worker that delivers a single web push notification to a subscription.
  One job per subscription (fan-out from Push.deliver/2).
  """

  use Oban.Worker, queue: :default, max_attempts: 3

  # Delivers to an arbitrary push endpoint (FCM/Mozilla/etc). On the shared
  # :default queue, so bound it tightly to protect the cleanup crons.
  @impl Oban.Worker
  def timeout(_job), do: :timer.minutes(1)

  alias Inkwell.Push
  alias Inkwell.Push.{PushSubscription, WebPush}
  alias Inkwell.Repo

  require Logger

  @impl Oban.Worker
  def perform(%Oban.Job{args: %{"subscription_id" => sub_id, "payload" => payload}}) do
    case Repo.get(PushSubscription, sub_id) do
      nil ->
        Logger.debug("[WebPush] Subscription #{sub_id} not found, skipping")
        :ok

      sub ->
        send_push(sub, payload)
    end
  end

  defp send_push(sub, payload) do
    if Push.configured?() do
      case WebPush.send(Jason.encode!(payload), sub) do
        {:ok, code} when code in 200..299 ->
          Logger.debug("[WebPush] Delivered to #{sub.endpoint}")
          :ok

        {:ok, code} when code in [404, 410] ->
          Logger.info("[WebPush] Subscription gone (#{code}), deleting #{sub.endpoint}")
          Push.delete_by_endpoint(sub.endpoint)
          :ok

        {:ok, 429} ->
          Logger.warning("[WebPush] Rate limited for #{sub.endpoint}")
          {:error, :rate_limited}

        {:ok, code} when code >= 500 ->
          Logger.warning("[WebPush] Server error #{code} for #{sub.endpoint}")
          {:error, "server_error_#{code}"}

        {:ok, code} ->
          Logger.warning("[WebPush] Unexpected #{code} for #{sub.endpoint}, treating as permanent failure")
          :ok

        # Can never work, so don't keep trying.
        {:error, reason} when reason in [:blocked_url, :invalid_keys] ->
          Logger.warning("[WebPush] Unusable subscription (#{reason}), deleting #{sub.endpoint}")
          Push.delete_by_endpoint(sub.endpoint)
          :ok

        {:error, reason} ->
          Logger.warning("[WebPush] Send failed: #{inspect(reason)}")
          {:error, reason}
      end
    else
      Logger.warning("[WebPush] VAPID not configured, skipping push")
      :ok
    end
  end
end
