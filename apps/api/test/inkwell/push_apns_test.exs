defmodule Inkwell.PushApnsTest do
  use Inkwell.DataCase, async: false
  use Oban.Testing, repo: Inkwell.Repo

  alias Inkwell.{Push, Repo}
  alias Inkwell.Push.{Apns, Device}
  alias Inkwell.Workers.FcmPushWorker
  import Inkwell.Factory

  @token String.duplicate("ab", 32)

  setup do
    jwk = JOSE.JWK.generate_key({:ec, "P-256"})
    {_, pem} = JOSE.JWK.to_pem(jwk)
    cfg = %{key_id: "KEY1234567", team_id: "TEAM123456", private_key: pem, topic: "social.inkwell.app"}
    Application.put_env(:inkwell, :apns, cfg)
    Apns.forget_token(cfg)

    on_exit(fn ->
      Apns.forget_token(cfg)
      Application.delete_env(:inkwell, :apns)
    end)

    %{jwk: jwk}
  end

  # `answers` maps "production"/"sandbox" to {status, reason}.
  defp stub_apns(answers) do
    test_pid = self()

    Req.Test.stub(Apns, fn conn ->
      env = if conn.host =~ "sandbox", do: "sandbox", else: "production"
      {:ok, body, conn} = Plug.Conn.read_body(conn)
      send(test_pid, {:apns, env, conn.request_path, Jason.decode!(body), Map.new(conn.req_headers)})

      case Map.get(answers, env, {200, nil}) do
        {200, _} -> Plug.Conn.send_resp(conn, 200, "")
        {status, reason} -> conn |> Plug.Conn.put_status(status) |> Req.Test.json(%{"reason" => reason})
      end
    end)
  end

  test "an iPhone gets the notification from Apple, with the page to open under body" do
    stub_apns(%{})
    user = create_user()
    {:ok, device} = Push.register_device(user.id, nil, %{"token" => @token, "platform" => "ios"})

    payload = %{"title" => "New letter", "body" => "Andrew sent you a letter", "tag" => "inkwell-letter-1", "data" => %{"url" => "/letters/1"}}
    assert :ok = perform_job(FcmPushWorker, %{"device_id" => device.id, "payload" => payload})

    assert_received {:apns, "production", path, msg, headers}
    assert path == "/3/device/" <> @token
    assert msg["aps"]["alert"] == %{"title" => "New letter", "body" => "Andrew sent you a letter"}
    assert msg["body"] == %{"url" => "/letters/1"}
    refute Map.has_key?(msg, "collapse_id")
    assert headers["apns-topic"] == "social.inkwell.app"
    assert headers["apns-push-type"] == "alert"
    assert headers["apns-collapse-id"] == "inkwell-letter-1"
    assert "bearer " <> _ = headers["authorization"]
  end

  test "a token from an Xcode build is tried on Apple's sandbox" do
    stub_apns(%{"production" => {400, "BadDeviceToken"}})
    user = create_user()
    {:ok, device} = Push.register_device(user.id, nil, %{"token" => @token, "platform" => "ios"})

    assert :ok = perform_job(FcmPushWorker, %{"device_id" => device.id, "payload" => %{"title" => "x", "body" => "y"}})
    assert_received {:apns, "production", _, _, _}
    assert_received {:apns, "sandbox", _, _, _}
    assert Repo.get(Device, device.id)
  end

  test "a deleted app's iPhone is forgotten" do
    stub_apns(%{"production" => {410, "Unregistered"}})
    user = create_user()
    {:ok, device} = Push.register_device(user.id, nil, %{"token" => @token, "platform" => "ios"})

    assert :ok = perform_job(FcmPushWorker, %{"device_id" => device.id, "payload" => %{"title" => "x", "body" => "y"}})
    refute Repo.get(Device, device.id)
  end

  test "a token neither Apple server knows is forgotten" do
    stub_apns(%{"production" => {400, "BadDeviceToken"}, "sandbox" => {400, "BadDeviceToken"}})
    user = create_user()
    {:ok, device} = Push.register_device(user.id, nil, %{"token" => @token, "platform" => "ios"})

    assert :ok = perform_job(FcmPushWorker, %{"device_id" => device.id, "payload" => %{"title" => "x", "body" => "y"}})
    refute Repo.get(Device, device.id)
  end

  test "an expired signing token is replaced and the job retried" do
    stub_apns(%{"production" => {403, "ExpiredProviderToken"}})
    user = create_user()
    {:ok, device} = Push.register_device(user.id, nil, %{"token" => @token, "platform" => "ios"})

    assert {:error, :retry} = perform_job(FcmPushWorker, %{"device_id" => device.id, "payload" => %{"title" => "x", "body" => "y"}})
    assert Repo.get(Device, device.id)
  end

  test "the signing token is ES256, from the team, with the key id", %{jwk: jwk} do
    {:ok, jwt} = Apns.signed_jwt(Application.get_env(:inkwell, :apns), 1_800_000_000)
    assert {true, %JOSE.JWT{fields: claims}, %JOSE.JWS{fields: header}} = JOSE.JWT.verify_strict(JOSE.JWK.to_public(jwk), ["ES256"], jwt)
    assert claims == %{"iss" => "TEAM123456", "iat" => 1_800_000_000}
    assert header["kid"] == "KEY1234567"
  end

  test "a new notification reaches the writer's iPhone" do
    stub_apns(%{})
    writer = create_user()
    reader = create_user()
    {:ok, _} = Push.register_device(writer.id, nil, %{"token" => @token, "platform" => "ios"})

    {:ok, _} = Inkwell.Accounts.create_notification(%{type: :ink, user_id: writer.id, actor_id: reader.id})

    assert_received {:apns, "production", _, %{"aps" => %{"alert" => %{"title" => "New ink"}}}, _}
  end

  test "the push carries the unread count for the app's icon" do
    stub_apns(%{})
    writer = create_user()
    reader = create_user()
    {:ok, _} = Push.register_device(writer.id, nil, %{"token" => @token, "platform" => "ios"})

    {:ok, _} = Inkwell.Accounts.create_notification(%{type: :ink, user_id: writer.id, actor_id: reader.id})
    assert_received {:apns, _, _, %{"aps" => %{"badge" => 1}}, _}

    {:ok, _} = Inkwell.Accounts.create_notification(%{type: :ink, user_id: writer.id, actor_id: create_user().id})
    assert_received {:apns, _, _, %{"aps" => %{"badge" => 2}}, _}
  end

  test "no number on the icon for a member who hides notification badges" do
    stub_apns(%{})
    writer = create_user()
    writer |> Ecto.Changeset.change(settings: %{"hide_notification_badges" => true}) |> Repo.update!()
    {:ok, _} = Push.register_device(writer.id, nil, %{"token" => @token, "platform" => "ios"})

    {:ok, _} = Inkwell.Accounts.create_notification(%{type: :ink, user_id: writer.id, actor_id: create_user().id})

    assert_received {:apns, _, _, %{"aps" => aps}, _}
    refute Map.has_key?(aps, "badge")
  end

  test "a push about someone on the fediverse or Bluesky names them" do
    stub_apns(%{})
    writer = create_user()
    {:ok, _} = Push.register_device(writer.id, nil, %{"token" => @token, "platform" => "ios"})

    {:ok, _} =
      Inkwell.Accounts.create_notification(%{
        type: :ink,
        user_id: writer.id,
        data: %{remote_actor: %{display_name: "Ada Lovelace", username: "ada", domain: "mastodon.social"}}
      })

    assert_received {:apns, _, _, %{"aps" => %{"alert" => %{"body" => "Ada Lovelace inked your entry"}}}, _}

    {:ok, _} =
      Inkwell.Accounts.create_notification(%{
        type: :comment,
        user_id: writer.id,
        data: %{remote_actor: %{display_name: "", username: "andrew.bsky.social", domain: "bsky.app"}}
      })

    assert_received {:apns, _, _, %{"aps" => %{"alert" => %{"body" => "andrew.bsky.social commented on your entry"}}}, _}
  end
end
