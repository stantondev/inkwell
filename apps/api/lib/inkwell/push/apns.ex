defmodule Inkwell.Push.Apns do
  @moduledoc """
  Sends notifications to the Inkwell app on iPhones through Apple's push
  service (APNs), directly: the app hands the page its APNs device token
  (expo-notifications on iOS), not a Firebase one.

  Configured with an APNs key from the Apple Developer account
  (Certificates, Identifiers & Profiles → Keys, "Apple Push Notifications
  service"): `APNS_KEY_ID`, `APNS_TEAM_ID` and `APNS_PRIVATE_KEY` (the .p8
  file's contents). The key signs a short ES256 token Apple accepts for up to
  an hour; it's reused for 40 minutes.

  Builds made in Xcode get tokens from Apple's sandbox, TestFlight and App
  Store builds from production. A device doesn't say which it has, so a token
  production calls bad is tried once on the sandbox before it's given up on.
  """

  require Logger

  @production "https://api.push.apple.com"
  @sandbox "https://api.sandbox.push.apple.com"
  @token_lifetime 40 * 60

  def configured?, do: config() != nil

  defp config do
    case Application.get_env(:inkwell, :apns) do
      %{key_id: k, team_id: t, private_key: p} = c when is_binary(k) and is_binary(t) and is_binary(p) ->
        Map.put_new(c, :topic, "social.inkwell.app")

      _ ->
        nil
    end
  end

  @doc """
  Send one notification (`message` from apns_message/1). Returns :ok,
  {:error, :unregistered} (the app was deleted or the token is no good:
  forget the device), {:error, :retry} or {:error, reason}.
  """
  def send_notification(token, %{} = message) do
    with %{} = cfg <- config() || {:error, :not_configured},
         {:ok, jwt} <- provider_token(cfg) do
      case post(@production, token, message, cfg, jwt) do
        {:error, :bad_token} ->
          case post(@sandbox, token, message, cfg, jwt) do
            {:error, :bad_token} -> {:error, :unregistered}
            other -> other
          end

        other ->
          other
      end
    end
  end

  defp post(host, token, message, cfg, jwt) do
    headers = [
      {"authorization", "bearer " <> jwt},
      {"apns-topic", cfg.topic},
      {"apns-push-type", "alert"},
      {"apns-priority", "10"}
    ]

    headers =
      case message[:collapse_id] do
        id when is_binary(id) and id != "" -> [{"apns-collapse-id", String.slice(id, 0, 64)} | headers]
        _ -> headers
      end

    case request(host <> "/3/device/" <> token, Map.delete(message, :collapse_id), headers) do
      {:ok, %{status: 200}} ->
        :ok

      {:ok, %{status: 410}} ->
        {:error, :unregistered}

      {:ok, %{status: 400, body: body}} ->
        case reason(body) do
          r when r in ["BadDeviceToken", "DeviceTokenNotForTopic"] -> {:error, :bad_token}
          r -> {:error, {:apns, 400, r}}
        end

      {:ok, %{status: 403, body: body}} ->
        # The signing token expired or was refused: make a new one next time.
        forget_token(cfg)
        {:error, {:apns, 403, reason(body)}} |> retry_if_token_problem()

      {:ok, %{status: status}} when status == 429 or status >= 500 ->
        {:error, :retry}

      {:ok, %{status: status, body: body}} ->
        {:error, {:apns, status, reason(body)}}

      {:error, error} ->
        Logger.warning("[APNs] request failed: #{inspect(error)}")
        {:error, :retry}
    end
  end

  defp retry_if_token_problem({:error, {:apns, 403, r}}) when r in ["ExpiredProviderToken", "InvalidProviderToken"],
    do: {:error, :retry}

  defp retry_if_token_problem(other), do: other

  defp reason(%{"reason" => r}), do: r

  defp reason(body) when is_binary(body) do
    case Jason.decode(body) do
      {:ok, %{"reason" => r}} -> r
      _ -> nil
    end
  end

  defp reason(_), do: nil

  @doc """
  The APNs payload for a push payload (Push.build_payload/2, possibly with
  string keys after an Oban job). expo-notifications hands the app what's
  under "body" as the notification's data, so the page to open goes there.
  """
  def apns_message(payload) do
    get = fn key -> payload[key] || payload[to_string(key)] end
    data = get.(:data) || %{}
    url = data[:url] || data["url"] || "/notifications"
    tag = to_string(get.(:tag) || "inkwell")

    aps = %{
      alert: %{title: get.(:title) || "Inkwell", body: get.(:body) || ""},
      sound: "default",
      "thread-id": tag
    }

    # The number on the app's icon (Push.app_badge/1). Absent = leave it alone.
    aps =
      case get.(:app_badge) do
        n when is_integer(n) and n >= 0 -> Map.put(aps, :badge, n)
        _ -> aps
      end

    %{
      aps: aps,
      body: %{url: to_string(url)},
      collapse_id: tag
    }
  end

  # ── The signing token ────────────────────────────────────────────────

  defp provider_token(cfg) do
    now = System.system_time(:second)

    case :persistent_term.get(term_key(cfg), nil) do
      {iat, jwt} when now - iat < @token_lifetime ->
        {:ok, jwt}

      _ ->
        case signed_jwt(cfg, now) do
          {:ok, jwt} ->
            :persistent_term.put(term_key(cfg), {now, jwt})
            {:ok, jwt}

          error ->
            error
        end
    end
  end

  @doc false
  def signed_jwt(cfg, now) do
    jwk = JOSE.JWK.from_pem(cfg.private_key)
    {_, jwt} = JOSE.JWT.sign(jwk, %{"alg" => "ES256", "kid" => cfg.key_id}, %{"iss" => cfg.team_id, "iat" => now}) |> JOSE.JWS.compact()
    {:ok, jwt}
  rescue
    e ->
      Logger.error("[APNs] can't sign with APNS_PRIVATE_KEY: #{Exception.message(e)}")
      {:error, :bad_key}
  end

  @doc false
  def forget_token(cfg), do: :persistent_term.erase(term_key(cfg))

  defp term_key(cfg), do: {__MODULE__, cfg.key_id}

  defp request(url, body, headers) do
    req_opts = Application.get_env(:inkwell, :apns_req_options, connect_options: [protocols: [:http2]])

    Req.request(
      [method: :post, url: url, json: body, headers: headers, receive_timeout: 10_000, retry: false] ++ req_opts
    )
  end
end
