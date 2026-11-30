defmodule Inkwell.GoogleServiceAccount do
  @moduledoc """
  Access tokens for Google APIs from a service account (the JSON key file
  Google hands out): a JWT signed with the account's private key is exchanged
  at Google for an access token, reused until a few minutes before it expires.

  Used for Firebase Cloud Messaging (Inkwell.Push.Fcm) and the Google Play
  Developer API (Inkwell.Billing.GooglePlay).
  """

  require Logger

  @token_url "https://oauth2.googleapis.com/token"

  @type account :: %{required(:client_email) => String.t(), required(:private_key) => String.t(), optional(atom) => any}

  @doc "Parse a service account JSON key file into the fields we use, or nil."
  def parse(json) when is_binary(json) do
    case Jason.decode(json) do
      {:ok, %{"client_email" => email, "private_key" => key} = m} when is_binary(email) and is_binary(key) ->
        %{client_email: email, private_key: key, project_id: m["project_id"]}

      _ ->
        nil
    end
  end

  def parse(_), do: nil

  @doc "An access token for `scope`: {:ok, token} | {:error, :retry | reason}."
  def access_token(%{client_email: email} = account, scope, req_options \\ []) do
    now = System.system_time(:second)
    cache_key = {__MODULE__, email, scope}

    case :persistent_term.get(cache_key, nil) do
      {token, expires_at} when expires_at > now + 300 ->
        {:ok, token}

      _ ->
        with {:ok, assertion} <- signed_jwt(account, scope, now),
             {:ok, %{status: 200, body: %{"access_token" => token} = body}} <-
               Req.request(
                 [method: :post, url: @token_url, receive_timeout: 10_000, retry: false] ++
                   req_options ++
                   [form: [grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: assertion]]
               ) do
          :persistent_term.put(cache_key, {token, now + (body["expires_in"] || 3600)})
          {:ok, token}
        else
          {:ok, %{status: status, body: body}} ->
            Logger.error("[Google] access token refused for #{email} (#{status}): #{inspect(body)}")
            {:error, :retry}

          {:error, reason} ->
            Logger.warning("[Google] access token failed: #{inspect(reason)}")
            {:error, :retry}
        end
    end
  end

  @doc "Forget a cached token (after Google answers 401)."
  def forget(%{client_email: email}, scope), do: :persistent_term.erase({__MODULE__, email, scope})

  @doc false
  def signed_jwt(account, scope, now) do
    header = %{alg: "RS256", typ: "JWT"}
    claims = %{iss: account.client_email, scope: scope, aud: @token_url, iat: now, exp: now + 3600}
    input = b64(Jason.encode!(header)) <> "." <> b64(Jason.encode!(claims))

    case :public_key.pem_decode(account.private_key) do
      [entry | _] ->
        key = :public_key.pem_entry_decode(entry)
        {:ok, input <> "." <> b64(:public_key.sign(input, :sha256, key))}

      _ ->
        {:error, :bad_private_key}
    end
  rescue
    e -> {:error, {:bad_private_key, Exception.message(e)}}
  end

  defp b64(data), do: Base.url_encode64(data, padding: false)
end
