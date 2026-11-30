defmodule Inkwell.Push.Fcm do
  @moduledoc """
  Sends notifications to the Inkwell app through Firebase Cloud Messaging
  (HTTP v1 API).

  Configured with the Firebase service account (`FCM_SERVICE_ACCOUNT`, the
  JSON file from Firebase → Project settings → Service accounts). Its private
  key signs a short JWT, exchanged at Google for an access token that's
  reused until a few minutes before it expires.
  """

  require Logger

  @scope "https://www.googleapis.com/auth/firebase.messaging"

  def configured?, do: config() != nil

  defp config do
    case Application.get_env(:inkwell, :fcm) do
      %{project_id: p, client_email: e, private_key: k} = c when is_binary(p) and is_binary(e) and is_binary(k) -> c
      _ -> nil
    end
  end

  @doc """
  Send one message. Returns :ok, {:error, :unregistered} (the app was
  uninstalled or the token replaced: forget the device), {:error, :retry}
  or {:error, reason}.
  """
  def send_message(token, %{} = message) do
    with %{} = cfg <- config() || {:error, :not_configured},
         {:ok, access} <- access_token(cfg) do
      url = "https://fcm.googleapis.com/v1/projects/#{cfg.project_id}/messages:send"
      body = %{message: Map.put(message, :token, token)}

      case request(:post, url, json: body, auth: {:bearer, access}) do
        {:ok, %{status: 200}} ->
          :ok

        {:ok, %{status: status, body: resp}} when status in [400, 404] ->
          if unregistered?(resp), do: {:error, :unregistered}, else: {:error, {:fcm, status, error_code(resp)}}

        {:ok, %{status: 401}} ->
          Inkwell.GoogleServiceAccount.forget(cfg, @scope)
          {:error, :retry}

        {:ok, %{status: status}} when status == 429 or status >= 500 ->
          {:error, :retry}

        {:ok, %{status: status, body: resp}} ->
          {:error, {:fcm, status, error_code(resp)}}

        {:error, reason} ->
          Logger.warning("[FCM] request failed: #{inspect(reason)}")
          {:error, :retry}
      end
    end
  end

  # FCM answers 404 UNREGISTERED when the app was uninstalled or its token
  # replaced; that device is gone for good.
  defp unregistered?(%{"error" => %{"details" => details}}) when is_list(details) do
    Enum.any?(details, &(&1["errorCode"] == "UNREGISTERED"))
  end

  defp unregistered?(%{"error" => %{"status" => "NOT_FOUND"}}), do: true
  defp unregistered?(_), do: false

  defp error_code(%{"error" => %{"status" => s}}), do: s
  defp error_code(_), do: nil

  defp access_token(cfg) do
    Inkwell.GoogleServiceAccount.access_token(cfg, @scope, Application.get_env(:inkwell, :fcm_req_options, []))
  end

  @doc false
  def signed_jwt(cfg, now), do: Inkwell.GoogleServiceAccount.signed_jwt(cfg, @scope, now)

  defp request(method, url, opts) do
    req_opts = Application.get_env(:inkwell, :fcm_req_options, [])
    Req.request([method: method, url: url, receive_timeout: 10_000, retry: false] ++ req_opts ++ opts)
  end
end
