defmodule Inkwell.Push.WebPush do
  @moduledoc """
  Sends one notification to a browser's push service (Web Push, `aesgcm`
  encoding, signed with our VAPID key).

  The endpoint is a URL a member's browser gave us, so it is not to be trusted:
  https only, never an internal address, no redirects, a short time limit, and
  only the first few KB of the answer are read (all we need is the status).
  """

  alias Inkwell.Download
  alias Inkwell.Federation.Http

  # The push services' limit (4096) less the padding length and the GCM tag.
  @max_message 4078
  @max_reply 16_384
  @timeout 15_000
  @jwt_ttl 12 * 3600
  @p256 {1, 2, 840, 10045, 3, 1, 7}

  @doc """
  Returns `{:ok, status}` or `{:error, reason}`. `:blocked_url` and
  `:invalid_keys` mean the subscription can never work.
  """
  def send(message, %{endpoint: endpoint, p256dh: p256dh, auth: auth}) when is_binary(message) do
    with :ok <- check_endpoint(endpoint),
         {:ok, sealed} <- encrypt(message, p256dh, auth) do
      headers = [
        {"ttl", "0"},
        {"content-type", "application/octet-stream"},
        {"content-encoding", "aesgcm"},
        {"encryption", "salt=" <> b64(sealed.salt)},
        {"crypto-key", "dh=#{b64(sealed.public_key)};p256ecdsa=#{vapid()[:public_key]}"},
        {"authorization", "WebPush " <> vapid_token(endpoint)}
      ]

      opts = [
        method: "POST",
        body: sealed.ciphertext,
        follow_redirects: false,
        check: &check_endpoint/1,
        max_bytes: @max_reply,
        on_limit: :truncate,
        timeout: @timeout
      ]

      case requester().(endpoint, headers, opts) do
        {:ok, {status, _headers, _body}} -> {:ok, status}
        {:error, reason} -> {:error, reason}
      end
    end
  end

  @doc "`:ok` for an address we're willing to send to, else `{:error, :blocked_url}`."
  def check_endpoint("https://" <> _ = url), do: Http.validate_url(url)
  def check_endpoint(_), do: {:error, :blocked_url}

  @doc """
  Encrypts for one browser, as in draft-ietf-webpush-encryption-04. Returns
  `{:ok, %{ciphertext, salt, public_key}}` or `{:error, :invalid_keys}`.
  """
  def encrypt(message, _p256dh, _auth) when byte_size(message) > @max_message, do: {:error, :message_too_large}

  def encrypt(message, p256dh, auth) do
    {our_public, our_private} = :crypto.generate_key(:ecdh, :prime256v1)

    with {:ok, <<4, _::binary-size(64)>> = their_public} <- unb64(p256dh),
         {:ok, <<_::binary-size(16)>> = secret} <- unb64(auth),
         {:ok, shared} <- shared_secret(their_public, our_private) do
      salt = :crypto.strong_rand_bytes(16)
      ikm = hkdf(secret, shared, "Content-Encoding: auth\0", 32)
      context = "P-256\0" <> <<65::16>> <> their_public <> <<65::16>> <> our_public
      key = hkdf(salt, ikm, "Content-Encoding: aesgcm\0" <> context, 16)
      nonce = hkdf(salt, ikm, "Content-Encoding: nonce\0" <> context, 12)

      # Two bytes of padding length: no padding.
      {text, tag} = :crypto.crypto_one_time_aead(:aes_128_gcm, key, nonce, <<0::16>> <> message, "", true)
      {:ok, %{ciphertext: text <> tag, salt: salt, public_key: our_public}}
    else
      _ -> {:error, :invalid_keys}
    end
  end

  @doc "A new VAPID key pair, for a server being set up."
  def generate_vapid_keys do
    {public, private} = :crypto.generate_key(:ecdh, :prime256v1)
    %{public_key: b64(public), private_key: b64(private)}
  end

  # A point that isn't on the curve raises.
  defp shared_secret(their_public, our_private) do
    {:ok, :crypto.compute_key(:ecdh, their_public, our_private, :prime256v1)}
  rescue
    _ in [ErlangError, ArgumentError] -> :error
  end

  defp hkdf(salt, ikm, info, length) do
    prk = :crypto.mac(:hmac, :sha256, salt, ikm)
    :hmac |> :crypto.mac(:sha256, prk, info <> <<1>>) |> binary_part(0, length)
  end

  defp vapid_token(endpoint) do
    vapid = vapid()
    {:ok, public} = unb64(vapid[:public_key])
    {:ok, private} = unb64(vapid[:private_key])
    jwk = JOSE.JWK.from_key({:ECPrivateKey, 1, private, {:namedCurve, @p256}, public, nil})
    claims = %{"aud" => origin(endpoint), "exp" => System.system_time(:second) + @jwt_ttl, "sub" => vapid[:subject]}
    {_, token} = jwk |> JOSE.JWT.sign(%{"alg" => "ES256"}, claims) |> JOSE.JWS.compact()
    token
  end

  defp origin(endpoint) do
    %URI{scheme: scheme, host: host, port: port} = URI.parse(endpoint)
    if port == URI.default_port(scheme), do: "#{scheme}://#{host}", else: "#{scheme}://#{host}:#{port}"
  end

  defp vapid, do: Application.fetch_env!(:inkwell, :vapid)

  # Tests stand in for the push service here.
  defp requester, do: Application.get_env(:inkwell, :web_push_requester, &Download.request/3)

  defp b64(bin), do: Base.url_encode64(bin, padding: false)

  defp unb64(text) when is_binary(text), do: text |> String.trim_trailing("=") |> Base.url_decode64(padding: false)
  defp unb64(_), do: :error
end
