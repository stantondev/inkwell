defmodule Inkwell.DownloadTest do
  use ExUnit.Case, async: true

  alias Inkwell.Download

  # A tiny server that answers each connection with `fun.(socket, request)`.
  defp serve(fun) do
    {:ok, listen} = :gen_tcp.listen(0, [:binary, active: false, reuseaddr: true, ip: {127, 0, 0, 1}])
    {:ok, port} = :inet.port(listen)
    test = self()

    pid =
      spawn_link(fn ->
        Stream.repeatedly(fn ->
          {:ok, s} = :gen_tcp.accept(listen)
          {:ok, req} = :gen_tcp.recv(s, 0, 2_000)
          send(test, {:request, req})
          fun.(s, req)
          :gen_tcp.close(s)
        end)
        |> Stream.run()
      end)

    on_exit(fn -> Process.exit(pid, :kill) end)
    "http://127.0.0.1:#{port}"
  end

  # Sends until the client hangs up (or 200 MB), then reports how much went out.
  defp pour(s, test, chunk, sent \\ 0) do
    if sent < 200_000_000 and :gen_tcp.send(s, chunk) == :ok,
      do: pour(s, test, chunk, sent + byte_size(chunk)),
      else: send(test, {:sent, sent})
  end

  test "returns status, headers and the exact bytes" do
    body = "héllo " <> <<0, 255, 200>>
    url = serve(fn s, _ -> :gen_tcp.send(s, "HTTP/1.1 200 OK\r\nX-Thing: Yes\r\ncontent-length: #{byte_size(body)}\r\n\r\n#{body}") end)

    assert {:ok, {200, headers, ^body}} = Download.request(url <> "/a b?q=é&x=%20", [{~c"signature", ~c"keyId=\"k\""}])
    assert Download.header(headers, "x-thing") == "Yes"
    assert_received {:request, req}
    assert req =~ "GET /a%20b?q=%C3%A9&x=%20 HTTP/1.1"
    assert req =~ ~s(signature: keyId="k")
  end

  test "hangs up on an endless page, whatever its status" do
    test = self()
    chunk = :binary.copy("x", 64_000)

    for status <- ["200 OK", "404 Not Found"] do
      url = serve(fn s, _ -> :gen_tcp.send(s, "HTTP/1.1 #{status}\r\n\r\n") && pour(s, test, chunk) end)
      assert {:error, :too_large} = Download.request(url, [], max_bytes: 1_000_000)
      assert_receive {:sent, sent}, 5_000
      # What was on the wire when we hung up, not the 200 MB on offer.
      assert sent < 20_000_000
    end
  end

  test "can keep the start of a long page" do
    test = self()
    url = serve(fn s, _ -> :gen_tcp.send(s, "HTTP/1.1 200 OK\r\n\r\n<title>Hi</title>") && pour(s, test, :binary.copy("y", 64_000)) end)
    assert {:ok, {200, _, body}} = Download.request(url, [], max_bytes: 10_000, on_limit: :truncate)
    assert byte_size(body) == 10_000
    assert String.starts_with?(body, "<title>Hi</title>")
  end

  test "exactly at the limit is fine" do
    url = serve(fn s, _ -> :gen_tcp.send(s, "HTTP/1.1 200 OK\r\ncontent-length: 5\r\n\r\n12345") end)
    assert {:ok, {200, _, "12345"}} = Download.request(url, [], max_bytes: 5)
  end

  test "the timeout covers the whole download, not each piece" do
    url =
      serve(fn s, _ ->
        :gen_tcp.send(s, "HTTP/1.1 200 OK\r\ncontent-length: 1000\r\n\r\n")
        Enum.each(1..40, fn _ -> :gen_tcp.send(s, "."); Process.sleep(50) end)
      end)

    {us, result} = :timer.tc(fn -> Download.request(url, [], timeout: 300) end)
    assert result == {:error, :timeout}
    assert us < 1_500_000
  end

  test "follows redirects, checking each one first" do
    url =
      serve(fn s, req ->
        if req =~ "GET /start",
          do: :gen_tcp.send(s, "HTTP/1.1 302 Found\r\nLocation: /end\r\ncontent-length: 0\r\n\r\n"),
          else: :gen_tcp.send(s, "HTTP/1.1 200 OK\r\ncontent-length: 4\r\n\r\ndone")
      end)

    assert {:ok, {200, _, "done"}} = Download.request(url <> "/start")
    assert {:ok, {302, _, _}} = Download.request(url <> "/start", [], follow_redirects: false)

    no_end = fn u -> if String.ends_with?(u, "/end"), do: {:error, :blocked_url}, else: :ok end
    assert {:error, :blocked_url} = Download.request(url <> "/start", [], check: no_end)
  end

  test "a redirect loop stops" do
    url = serve(fn s, _ -> :gen_tcp.send(s, "HTTP/1.1 302 Found\r\nLocation: /again\r\ncontent-length: 0\r\n\r\n") end)
    assert {:error, :too_many_redirects} = Download.request(url)
  end

  test "posts a body" do
    url = serve(fn s, _ -> :gen_tcp.send(s, "HTTP/1.1 200 OK\r\ncontent-length: 2\r\n\r\n{}") end)
    assert {:ok, {200, _, "{}"}} = Download.request(url, [{"content-type", "application/json"}], method: "POST", body: ~s({"a":1}))
    assert_received {:request, req}
    assert req =~ "content-length: 7"
    assert req =~ ~s({"a":1})
  end

  test "a signed request's own host header is sent once, unchanged" do
    url = serve(fn s, _ -> :gen_tcp.send(s, "HTTP/1.1 200 OK\r\ncontent-length: 0\r\n\r\n") end)
    assert {:ok, _} = Download.request(url, [{~c"host", ~c"signed.example"}, {~c"date", ~c"Mon, 28 Dec 2026 13:00:00 GMT"}])
    assert_received {:request, req}
    assert Regex.scan(~r/^host: (.*)\r$/im, req, capture: :all_but_first) == [["signed.example"]]
    assert req =~ "date: Mon, 28 Dec 2026 13:00:00 GMT"
  end

  test "bad addresses are errors, not crashes" do
    assert {:error, {:failed_connect, _}} = Download.request("http://127.0.0.1:1/")
    assert {:error, :invalid_url} = Download.request("ftp://example.com/x")
    assert {:error, :invalid_url} = Download.request("nonsense")
  end
end
