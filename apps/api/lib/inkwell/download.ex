defmodule Inkwell.Download do
  @moduledoc """
  Reads something from another server without trusting it to be small or quick.

  `:httpc` hands back the whole body whatever its size, as a character list
  unless told otherwise (16 bytes of memory per byte received: a 5 MB response
  held 81 MB, measured 2026-12-28). This reads chunk by chunk as binaries and
  hangs up at `:max_bytes`, for every status, so an endless error page is cut
  off too.

  One connection per request, closed afterwards. No pool: we talk to thousands
  of servers, most of them once.
  """

  @default_max_bytes 5_000_000
  @redirects [301, 302, 303, 307, 308]
  @max_redirects 5

  @doc """
  Returns `{:ok, {status, headers, body}}` (header names lowercase, everything
  binaries) or `{:error, reason}`.

  Options:

    * `:max_bytes` - the most to read (default 5 MB)
    * `:on_limit` - `:error` (default, `{:error, :too_large}`) or `:truncate`
      (keep what fits; for pages where only the start matters)
    * `:timeout` - ms for the whole thing, redirects included (default 5s)
    * `:connect_timeout` - ms per connection (default 3s)
    * `:follow_redirects` - default true, up to 5
    * `:check` - called with the URL of every hop; anything but `:ok` stops.
      This is where callers refuse internal addresses, so a redirect can't be
      used to reach one.
    * `:method`, `:body` - default GET without a body
  """
  def request(url, headers \\ [], opts \\ []) when is_binary(url) do
    opts =
      Keyword.merge(
        [
          max_bytes: @default_max_bytes,
          on_limit: :error,
          timeout: 5_000,
          connect_timeout: 3_000,
          follow_redirects: true,
          check: fn _ -> :ok end,
          method: "GET",
          body: nil
        ],
        opts
      )

    headers = Enum.map(headers, fn {k, v} -> {to_string(k), to_bytes(v)} end)
    deadline = now() + opts[:timeout]
    hop(url, headers, opts, deadline, if(opts[:follow_redirects], do: @max_redirects, else: 0))
  end

  defp hop(url, headers, opts, deadline, redirects_left) do
    with :ok <- opts[:check].(url),
         {:ok, {status, resp_headers, _} = response} <- fetch(url, headers, opts, deadline) do
      location = status in @redirects && header(resp_headers, "location")

      cond do
        !location or !opts[:follow_redirects] -> {:ok, response}
        redirects_left == 0 -> {:error, :too_many_redirects}
        true -> hop(next_url(url, location), headers, opts, deadline, redirects_left - 1)
      end
    end
  rescue
    # A malformed Location, or a URL Mint refuses.
    e in [URI.Error, ArgumentError] -> {:error, {:invalid_url, Exception.message(e)}}
  end

  defp next_url(url, location), do: url |> URI.merge(location) |> URI.to_string()

  defp fetch(url, headers, opts, deadline) do
    uri = URI.parse(url)

    with {:ok, scheme} <- scheme(uri),
         {:ok, conn} <- connect(scheme, uri, opts, deadline) do
      try do
        with {:ok, conn, ref} <- send_request(conn, opts[:method], target(uri), headers, opts[:body]) do
          read(conn, ref, opts, deadline, %{status: nil, headers: [], chunks: [], size: 0})
        end
      after
        Mint.HTTP.close(conn)
      end
    end
  end

  defp scheme(%URI{host: host}) when host in [nil, ""], do: {:error, :invalid_url}
  defp scheme(%URI{scheme: "https"}), do: {:ok, :https}
  defp scheme(%URI{scheme: "http"}), do: {:ok, :http}
  defp scheme(_), do: {:error, :invalid_url}

  defp connect(scheme, uri, opts, deadline) do
    case remaining(deadline) do
      0 ->
        {:error, :timeout}

      left ->
        transport = [timeout: min(opts[:connect_timeout], left)]

        transport =
          if scheme == :https, do: transport ++ [cacerts: :public_key.cacerts_get()], else: transport

        case Mint.HTTP.connect(scheme, uri.host, uri.port,
               mode: :passive,
               protocols: [:http1],
               transport_opts: transport
             ) do
          {:ok, conn} -> {:ok, conn}
          # The shape :httpc used, which callers know.
          {:error, e} -> {:error, {:failed_connect, [{:to_address, {uri.host, uri.port}}, {:inet, [:inet], reason(e)}]}}
        end
    end
  end

  defp send_request(conn, method, target, headers, body) do
    case Mint.HTTP.request(conn, method, target, headers, body) do
      {:ok, conn, ref} -> {:ok, conn, ref}
      {:error, _conn, e} -> {:error, reason(e)}
    end
  end

  # Links people paste carry spaces and accents; what's already escaped stays.
  defp target(uri) do
    path = if uri.path in [nil, ""], do: "/", else: uri.path
    target = if uri.query, do: path <> "?" <> uri.query, else: path
    URI.encode(target, &(&1 == ?% or URI.char_unescaped?(&1)))
  end

  defp read(conn, ref, opts, deadline, acc) do
    case remaining(deadline) do
      0 ->
        {:error, :timeout}

      left ->
        case Mint.HTTP.recv(conn, 0, left) do
          {:ok, conn, responses} -> take(responses, conn, ref, opts, deadline, acc)
          {:error, _conn, e, _responses} -> {:error, reason(e)}
        end
    end
  end

  defp take([], conn, ref, opts, deadline, acc), do: read(conn, ref, opts, deadline, acc)

  defp take([{:status, ref, status} | rest], conn, ref, opts, deadline, acc),
    do: take(rest, conn, ref, opts, deadline, %{acc | status: status, headers: []})

  defp take([{:headers, ref, headers} | rest], conn, ref, opts, deadline, acc),
    do: take(rest, conn, ref, opts, deadline, %{acc | headers: acc.headers ++ headers})

  defp take([{:data, ref, data} | rest], conn, ref, opts, deadline, acc) do
    size = acc.size + byte_size(data)
    max = opts[:max_bytes]

    cond do
      size <= max ->
        take(rest, conn, ref, opts, deadline, %{acc | chunks: [data | acc.chunks], size: size})

      opts[:on_limit] == :truncate ->
        finish(%{acc | chunks: [binary_part(data, 0, max - acc.size) | acc.chunks]})

      true ->
        {:error, :too_large}
    end
  end

  defp take([{:done, ref} | _], _conn, ref, _opts, _deadline, acc), do: finish(acc)
  defp take([{:error, ref, e} | _], _conn, ref, _opts, _deadline, _acc), do: {:error, reason(e)}

  defp finish(acc) do
    {:ok, {acc.status, acc.headers, acc.chunks |> Enum.reverse() |> IO.iodata_to_binary()}}
  end

  @doc "First value of a response header, by lowercase name, or nil."
  def header(headers, name) do
    Enum.find_value(headers, fn {k, v} -> String.downcase(k) == name && v end)
  end

  defp to_bytes(v) when is_binary(v), do: v
  defp to_bytes(v) when is_list(v), do: IO.iodata_to_binary(v)

  defp reason(%{reason: reason}), do: reason
  defp reason(other), do: other

  defp remaining(deadline), do: max(deadline - now(), 0)
  defp now, do: System.monotonic_time(:millisecond)
end
