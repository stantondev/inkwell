defmodule Inkwell.Workers.FcmPushWorker do
  @moduledoc """
  Delivers one notification to one phone running the Inkwell app
  (Push.deliver_to_devices/2): Android through Firebase, iPhones through
  Apple's push service. (Named for FCM, which came first; renaming an Oban
  worker would strand queued jobs.)
  """

  use Oban.Worker, queue: :default, max_attempts: 3

  @impl Oban.Worker
  def timeout(_job), do: :timer.minutes(1)

  alias Inkwell.Push
  alias Inkwell.Push.{Apns, Device, Fcm}
  alias Inkwell.Repo

  require Logger

  @impl Oban.Worker
  def perform(%Oban.Job{args: %{"device_id" => id, "payload" => payload}}) do
    case Repo.get(Device, id) do
      nil ->
        :ok

      device ->
        case deliver(device, payload) do
          :ok ->
            :ok

          {:error, :unregistered} ->
            Repo.delete(device)
            :ok

          {:error, :retry} ->
            {:error, :retry}

          {:error, :not_configured} ->
            :ok

          {:error, reason} ->
            Logger.warning("[App push] not delivered to device #{id}: #{inspect(reason)}")
            :ok
        end
    end
  end

  defp deliver(%Device{platform: "ios"} = device, payload), do: Apns.send_notification(device.token, Apns.apns_message(payload))
  defp deliver(device, payload), do: Fcm.send_message(device.token, Push.fcm_message(payload))
end
