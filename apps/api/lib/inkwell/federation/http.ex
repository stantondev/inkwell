defmodule Inkwell.Federation.Http do
  @moduledoc """
  Shared HTTP helpers for federation with proper TLS certificate verification.

  Erlang's :httpc requires explicit SSL options on OTP 25+ to validate
  certificates against the built-in CA store. Without them, connections
  to modern TLS servers (Mastodon, etc.) fail silently.
  """

  require Logger

  @user_agent ~c"Inkwell/0.1 (+https://inkwell.social)"

  # Private/internal IP ranges and hostnames that must never be fetched.
  # Prevents SSRF attacks where malicious AP objects reference internal services.
  @blocked_hostnames ~w(localhost)
  @blocked_tlds ~w(.internal .local .localhost)

  @doc """
  Validates that a URL is safe to fetch (not pointing to internal/private services).
  Returns :ok or {:error, :blocked_url}.
  """
  def validate_url(url) when is_binary(url) do
    case URI.parse(url) do
      %URI{scheme: scheme} when scheme not in ["http", "https"] ->
        {:error, :blocked_url}

      %URI{host: nil} ->
        {:error, :blocked_url}

      %URI{host: host} ->
        host = host |> String.downcase() |> String.trim_trailing(".")

        cond do
          # Block known internal hostnames
          host in @blocked_hostnames ->
            {:error, :blocked_url}

          # Block internal TLDs (.internal, .local, .localhost)
          Enum.any?(@blocked_tlds, &String.ends_with?(host, &1)) ->
            {:error, :blocked_url}

          # Block IP addresses in private ranges
          is_private_ip?(host) ->
            {:error, :blocked_url}

          true ->
            :ok
        end
    end
  end

  def validate_url(_), do: {:error, :blocked_url}

  defp is_private_ip?(host) do
    case :inet.parse_address(String.to_charlist(host)) do
      {:ok, ip} -> private_ip?(ip)
      _ -> false
    end
  end

  defp private_ip?({a, _, _, _}) when a in [0, 10, 127], do: true
  defp private_ip?({172, b, _, _}) when b in 16..31, do: true
  defp private_ip?({192, 168, _, _}), do: true
  # Link-local / cloud metadata
  defp private_ip?({169, 254, _, _}), do: true
  # :: and ::1
  defp private_ip?({0, 0, 0, 0, 0, 0, 0, h}) when h in [0, 1], do: true
  # An IPv4 address written as IPv6 (::ffff:127.0.0.1)
  defp private_ip?({0, 0, 0, 0, 0, 0xFFFF, g, h}), do: private_ip?({div(g, 256), rem(g, 256), div(h, 256), rem(h, 256)})
  # Link-local fe80::/10 and private fc00::/7 (Fly's internal network is fdaa:)
  defp private_ip?({a, _, _, _, _, _, _, _}) when a in 0xFE80..0xFEBF or a in 0xFC00..0xFDFF, do: true
  defp private_ip?(_), do: false

  # Per-domain rate limiting for outbound GET requests.
  # Prevents DDoS amplification: a flood of inbound activities with different actor URIs
  # on the same domain would cause us to hammer that domain with fetches.
  @domain_rate_table :federation_domain_rate
  @domain_rate_window_ms 5_000  # 5-second window
  @domain_rate_max 10  # max 10 requests per domain per window

  @doc """
  Checks per-domain rate limit for outbound federation fetches.
  Returns :ok or {:error, :domain_rate_limited}.
  """
  def check_domain_rate(url) do
    ensure_domain_rate_table()
    domain = URI.parse(url) |> Map.get(:host, "unknown") |> String.downcase()
    now = System.system_time(:millisecond)
    window_start = now - @domain_rate_window_ms
    key = {:domain_rate, domain}

    case :ets.lookup(@domain_rate_table, key) do
      [{^key, timestamps}] ->
        recent = Enum.filter(timestamps, &(&1 > window_start))
        if length(recent) >= @domain_rate_max do
          {:error, :domain_rate_limited}
        else
          :ets.insert(@domain_rate_table, {key, Enum.take([now | recent], @domain_rate_max)})
          :ok
        end

      [] ->
        :ets.insert(@domain_rate_table, {key, [now]})
        :ok
    end
  end

  defp ensure_domain_rate_table do
    if :ets.whereis(@domain_rate_table) == :undefined do
      :ets.new(@domain_rate_table, [:set, :public, :named_table])
    end
  rescue
    ArgumentError -> :ok
  end

  # Build SSL options once at module load — :public_key.cacerts_get() is OTP 25+
  # (Dockerfile uses Erlang 27, so this is safe)
  #
  # Aggressive timeouts: 5s end-to-end, 3s connect. These bound the worst case
  # for a synchronous outbound fetch inside an inbox POST. A healthy fediverse
  # server responds in <1s; anything slower is broken or hostile and we should
  # reject the activity (Mastodon will retry with backoff). Mastodon, Pleroma,
  # and GoToSocial all use 5-10s outbound timeouts for federation fetches.
  #
  # The 30s/15s previous values let a single slow remote tie up a Phoenix
  # process for 30 seconds, contributing to the multi-endpoint slowdowns
  # observed at peak fan-out times.
  defp http_opts do
    [
      {:ssl, Inkwell.SSL.httpc_opts()},
      {:timeout, 5_000},
      {:connect_timeout, 3_000}
    ]
  end

  @doc """
  Make a signed GET request with federation-appropriate headers.
  `extra_headers` is a list of `{charlist_key, charlist_value}` tuples.
  Returns `{:ok, {status, body_string}}` or `{:error, reason}`.
  """
  # Reads at most 5 MB (`Inkwell.Download`; `{:error, :too_large}` past that).
  # Every redirect is checked with `validate_url/1`; `follow_redirects: false`
  # returns the redirect itself instead.
  def get(url, extra_headers \\ [], opts \\ []) do
    case validate_url(url) do
      {:error, :blocked_url} ->
        Logger.warning("Federation HTTP GET blocked — URL targets internal/private address: #{url}")
        {:error, :blocked_url}

      :ok ->
        case check_domain_rate(url) do
          {:error, :domain_rate_limited} ->
            Logger.warning("Federation HTTP GET rate-limited for domain in #{url}")
            {:error, :domain_rate_limited}

          :ok ->
            headers = [{~c"user-agent", @user_agent} | extra_headers]

            # `timeout:` for the few non-federation reads that are slow by nature
            # (Mastodon's link timeline); federation fetches keep the 5s default.
            # `max_bytes:` for the odd large file.
            download_opts =
              opts
              |> Keyword.take([:timeout, :max_bytes, :follow_redirects])
              |> Keyword.put(:check, &validate_url/1)

            case Inkwell.Download.request(url, headers, download_opts) do
              {:ok, {status, _headers, body}} ->
                {:ok, {status, body}}

              {:error, reason} ->
                Logger.warning("Federation HTTP GET failed for #{url}: #{inspect(reason)}")
                {:error, reason}
            end
        end  # end domain rate check
    end
  end

  @ap_accept ~c"application/activity+json, application/ld+json"

  @doc """
  Fetches an ActivityPub object as a map. Tries an unsigned GET first and
  retries signed with the instance actor's key when the server answers 401 or
  403 (authorized fetch / secure mode).
  Returns `{:ok, map}`, `{:error, {:http_error, status}}` or `{:error, reason}`.
  """
  def get_object(url) when is_binary(url) do
    case get_map(url, [{~c"accept", @ap_accept}]) do
      {:error, {:http_error, status}} when status in [401, 403] ->
        case Inkwell.Federation.RemoteActor.instance_signing_headers(url) do
          {:ok, signed} -> get_map(url, signed)
          :error -> {:error, {:http_error, status}}
        end

      other ->
        other
    end
  end

  def get_object(_), do: {:error, :invalid_url}

  @doc """
  GETs a JSON API endpoint (Mastodon's public API). Returns `{:ok, decoded}`
  or an error. Doesn't follow redirects.
  """
  def get_json(url) when is_binary(url) do
    get_decoded(url, [{~c"accept", ~c"application/json"}], follow_redirects: false)
  end

  @doc """
  POSTs a JSON body to a public API endpoint (Misskey's `notes/show`) and
  decodes the answer. Same URL checks and per-domain limit as `get/3`.
  """
  def post_json(url, body) when is_binary(url) and is_map(body) do
    with :ok <- validate_url(url),
         :ok <- check_domain_rate(url) do
      headers = [
        {"user-agent", to_string(@user_agent)},
        {"accept", "application/json"},
        {"content-type", "application/json"}
      ]

      case Inkwell.Download.request(url, headers, method: "POST", body: Jason.encode!(body), follow_redirects: false) do
        {:ok, {status, _headers, resp}} when status in 200..299 ->
          Jason.decode(resp)

        {:ok, {status, _headers, _resp}} ->
          {:error, {:http_error, status}}

        {:error, reason} ->
          {:error, reason}
      end
    end
  end

  defp get_map(url, headers) do
    case get_decoded(url, headers) do
      {:ok, %{} = map} -> {:ok, map}
      {:ok, _} -> {:error, :invalid_json}
      error -> error
    end
  end

  defp get_decoded(url, headers, opts \\ []) do
    case get(url, headers, opts) do
      {:ok, {status, body}} when status in 200..299 ->
        case Jason.decode(body) do
          {:ok, decoded} -> {:ok, decoded}
          {:error, _} -> {:error, :invalid_json}
        end

      {:ok, {status, _}} ->
        {:error, {:http_error, status}}

      {:error, reason} ->
        {:error, reason}
    end
  end

  @doc """
  Make a POST request with the given body and headers.
  `headers` should be a list of `{charlist_key, charlist_value}` tuples
  (e.g. from HttpSignature.sign/5 — already in charlist format).
  Returns `:ok` on 2xx, `{:error, {:http_error, status}}` on HTTP errors,
  or `{:error, reason}` on network failures.
  """
  def post(url, body, headers) do
    url_cl = String.to_charlist(url)
    content_type = ~c"application/activity+json"
    # Use :erlang.binary_to_list/1, NOT String.to_charlist/1.
    # String.to_charlist converts UTF-8 to Unicode codepoints (integers > 255),
    # which :httpc can't send as raw bytes, causing silent timeouts.
    # :erlang.binary_to_list preserves the raw UTF-8 byte sequence.
    body_bytes = :erlang.binary_to_list(body)

    case :httpc.request(:post, {url_cl, headers, content_type, body_bytes}, http_opts(), body_format: :binary) do
      {:ok, {{_, status, _}, _resp_headers, _resp_body}} when status in 200..299 ->
        Logger.info("Federation POST to #{url} succeeded (#{status})")
        :ok

      {:ok, {{_, status, _}, _resp_headers, resp_body}} ->
        excerpt = resp_body |> binary_part(0, min(byte_size(resp_body), 200)) |> String.replace_invalid()
        Logger.warning("Federation POST to #{url} failed: HTTP #{status} — #{excerpt}")
        {:error, {:http_error, status}}

      {:error, reason} ->
        Logger.warning("Federation POST to #{url} failed: #{inspect(reason)}")
        {:error, reason}
    end
  end
end
