defmodule Inkwell.WebPushTest do
  use Inkwell.DataCase, async: false

  alias Inkwell.Federation.Http
  alias Inkwell.Push
  alias Inkwell.Push.{PushSubscription, WebPush}
  alias Inkwell.Workers.WebPushWorker

  @endpoint "https://push.example.com/send/abc"

  setup do
    vapid = WebPush.generate_vapid_keys()
    old = Application.get_env(:inkwell, :vapid)
    Application.put_env(:inkwell, :vapid, public_key: vapid.public_key, private_key: vapid.private_key, subject: "mailto:a@b.test")

    on_exit(fn ->
      Application.delete_env(:inkwell, :web_push_requester)
      if old, do: Application.put_env(:inkwell, :vapid, old), else: Application.delete_env(:inkwell, :vapid)
    end)

    {public, private} = :crypto.generate_key(:ecdh, :prime256v1)
    auth = :crypto.strong_rand_bytes(16)
    browser = %{public: public, private: private, auth: auth}
    {:ok, vapid: vapid, browser: browser, keys: %{"p256dh" => b64(public), "auth" => b64(auth)}}
  end

  defp b64(bin), do: Base.url_encode64(bin, padding: false)
  defp unb64(text), do: Base.url_decode64!(text, padding: false)

  defp answer(result) do
    test = self()

    Application.put_env(:inkwell, :web_push_requester, fn url, headers, opts ->
      send(test, {:sent, url, Map.new(headers), opts})
      result
    end)
  end

  # What the browser does with a message.
  defp decrypt(ciphertext, salt, server_public, browser) do
    hkdf = fn salt, ikm, info, len ->
      prk = :crypto.mac(:hmac, :sha256, salt, ikm)
      binary_part(:crypto.mac(:hmac, :sha256, prk, info <> <<1>>), 0, len)
    end

    shared = :crypto.compute_key(:ecdh, server_public, browser.private, :prime256v1)
    ikm = hkdf.(browser.auth, shared, "Content-Encoding: auth" <> <<0>>, 32)
    context = "P-256" <> <<0, 65::16>> <> browser.public <> <<65::16>> <> server_public
    key = hkdf.(salt, ikm, "Content-Encoding: aesgcm" <> <<0>> <> context, 16)
    nonce = hkdf.(salt, ikm, "Content-Encoding: nonce" <> <<0>> <> context, 12)
    size = byte_size(ciphertext) - 16
    <<text::binary-size(^size), tag::binary>> = ciphertext
    <<0, 0, message::binary>> = :crypto.crypto_one_time_aead(:aes_128_gcm, key, nonce, text, "", tag, false)
    message
  end

  defp subscribe(user, keys, endpoint \\ @endpoint), do: Push.subscribe(user.id, Map.put(keys, "endpoint", endpoint))

  defp deliver(sub), do: WebPushWorker.perform(%Oban.Job{args: %{"subscription_id" => sub.id, "payload" => %{"title" => "Héllo"}}})

  test "the browser can read it, and the VAPID token is ours", %{vapid: vapid, browser: browser, keys: keys} do
    answer({:ok, {201, [], ""}})
    sub = %{endpoint: @endpoint, p256dh: keys["p256dh"], auth: keys["auth"]}
    assert {:ok, 201} = WebPush.send("héllo", sub)

    assert_received {:sent, @endpoint, headers, opts}
    "salt=" <> salt = headers["encryption"]
    ["dh=" <> dh, "p256ecdsa=" <> key] = String.split(headers["crypto-key"], ";")
    assert decrypt(opts[:body], unb64(salt), unb64(dh), browser) == "héllo"

    assert key == vapid.public_key
    "WebPush " <> token = headers["authorization"]
    <<4, x::binary-size(32), y::binary-size(32)>> = unb64(vapid.public_key)
    jwk = JOSE.JWK.from_map(%{"kty" => "EC", "crv" => "P-256", "x" => b64(x), "y" => b64(y)})
    assert {true, %{fields: claims}, _} = JOSE.JWT.verify_strict(jwk, ["ES256"], token)
    assert claims["aud"] == "https://push.example.com"
    assert claims["sub"] == "mailto:a@b.test"

    # A hostile push service can't redirect us or make us hold a big reply.
    assert opts[:method] == "POST"
    assert opts[:follow_redirects] == false
    assert opts[:max_bytes] < 100_000
    assert opts[:check].("https://10.0.0.1/") == {:error, :blocked_url}
  end

  test "same format as the web_push_encryption library it replaced" do
    # Made with web_push_encryption 0.3.1; throwaway keys.
    [public, private, auth, salt, server_public, ciphertext] =
      ~w(BNlDdbTTOHHddMDZZBUqtjaqwjHAQmarQHsBV0tJsLLLVOd5E9th0stciEJ5yFD2CqH9qOElgYbfD9wqoD_T1YA
         8racYjLbR8DzmmddyR2K4fWlLfLEr3cjC1d_AhCU6zM KRJ7yUgi2wbnNPvA0MLHmg WWkpDkAAtD-1QO1MkRfDUg
         BDWCEGc_2HAM0GAmPHxfIlIc7THrukn3OuCkNXDBlTW-w4SD8zIGhK2cFdKz0Tqx1HNvNG_iFYWp54H21jqVYjU
         mLmE8BR-OKB-3HpThY0tolPNSMS9ohByWei8XEs4AjHRz1g62T0)
      |> Enum.map(&unb64/1)

    browser = %{public: public, private: private, auth: auth}
    assert decrypt(ciphertext, salt, server_public, browser) == "from the old library"
  end

  test "only outside https addresses can be registered", %{keys: keys} do
    user = create_user()

    for bad <- [
          "http://push.example.com/x",
          "https://127.0.0.1/x",
          "https://localhost./x",
          "https://inkwell-db.internal/x",
          "https://inkwell-db.internal./x",
          "https://[fdaa:0:1::3]:4000/x",
          "https://[::ffff:10.0.0.1]/x",
          "ftp://push.example.com/x",
          "nonsense"
        ] do
      assert {:error, %{errors: [endpoint: _]}} = subscribe(user, keys, bad)
    end

    for good <- ["https://fcm.googleapis.com/fcm/send/a:b", "https://updates.push.services.mozilla.com/wpush/v1/x", "https://web.push.apple.com/x"] do
      assert {:ok, _} = subscribe(user, keys, good)
    end
  end

  test "federation reads refuse Fly's private network too" do
    for url <- ["http://[fdaa:0:1::3]:4000/", "http://[fe90::1]/", "http://[::1]/", "http://[::ffff:127.0.0.1]/", "http://0.0.0.1/", "http://172.20.0.1/"],
        do: assert(Http.validate_url(url) == {:error, :blocked_url}, url)

    for url <- ["http://[2606:4700::1111]/", "https://172.32.0.1/", "https://mastodon.social/users/a"],
        do: assert(Http.validate_url(url) == :ok, url)
  end

  test "an old subscription with an internal address is dropped without a request", %{keys: keys} do
    answer({:ok, {201, [], ""}})
    user = create_user()
    sub = Repo.insert!(%PushSubscription{user_id: user.id, endpoint: "http://10.0.0.5/x", p256dh: keys["p256dh"], auth: keys["auth"]})
    assert :ok = deliver(sub)
    refute_received {:sent, _, _, _}
    refute Repo.get(PushSubscription, sub.id)
  end

  test "keys that can't work drop the subscription instead of crashing", %{keys: keys} do
    answer({:ok, {201, [], ""}})
    user = create_user()

    for {p256dh, auth} <- [{"x", keys["auth"]}, {b64(<<4, 1::512>>), keys["auth"]}, {keys["p256dh"], "short"}, {"%%%", "%%%"}] do
      {:ok, sub} = subscribe(user, %{"p256dh" => p256dh, "auth" => auth})
      assert :ok = deliver(sub)
      refute Repo.get(PushSubscription, sub.id)
    end

    refute_received {:sent, _, _, _}
  end

  test "what the push service answers decides what happens next", %{keys: keys} do
    user = create_user()

    for {reply, result, kept} <- [
          {{:ok, {201, [], ""}}, :ok, true},
          {{:ok, {429, [], ""}}, {:error, :rate_limited}, true},
          {{:ok, {503, [], ""}}, {:error, "server_error_503"}, true},
          {{:ok, {403, [], ""}}, :ok, true},
          {{:error, :timeout}, {:error, :timeout}, true},
          {{:ok, {410, [], ""}}, :ok, false}
        ] do
      answer(reply)
      {:ok, sub} = subscribe(user, keys)
      assert deliver(sub) == result
      assert !!Repo.get(PushSubscription, sub.id) == kept
    end
  end
end
