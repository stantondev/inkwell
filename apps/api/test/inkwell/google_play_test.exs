defmodule Inkwell.GooglePlayTest do
  use InkwellWeb.ConnCase, async: false
  use Oban.Testing, repo: Inkwell.Repo

  alias Inkwell.{Billing, Repo}
  alias Inkwell.Accounts.User
  alias Inkwell.Billing.GooglePlay
  import Inkwell.Factory

  @token "play-token-" <> String.duplicate("x", 40)
  @email "play@inkwell-test.iam.gserviceaccount.com"
  @scope "https://www.googleapis.com/auth/androidpublisher"

  setup do
    key = :public_key.generate_key({:rsa, 2048, 65537})
    pem = :public_key.pem_encode([:public_key.pem_entry_encode(:RSAPrivateKey, key)])

    Application.put_env(:inkwell, :google_play, %{
      package: "social.inkwell.app",
      product_id: "inkwell_plus",
      service_account: %{client_email: @email, private_key: pem},
      rtdn_token: "rtdn-secret"
    })

    Inkwell.GoogleServiceAccount.forget(%{client_email: @email}, @scope)

    on_exit(fn ->
      Application.delete_env(:inkwell, :google_play)
      Inkwell.GoogleServiceAccount.forget(%{client_email: @email}, @scope)
    end)

    :ok
  end

  defp sub(user_id, state, opts \\ []) do
    expiry = Keyword.get(opts, :expiry, DateTime.utc_now() |> DateTime.add(30, :day))

    %{
      "subscriptionState" => state,
      "acknowledgementState" => Keyword.get(opts, :ack, "ACKNOWLEDGEMENT_STATE_PENDING"),
      "linkedPurchaseToken" => Keyword.get(opts, :linked),
      "externalAccountIdentifiers" => %{"obfuscatedExternalAccountId" => user_id},
      "lineItems" => [
        %{
          "productId" => Keyword.get(opts, :product, "inkwell_plus"),
          "expiryTime" => DateTime.to_iso8601(expiry),
          "offerDetails" => %{"basePlanId" => Keyword.get(opts, :plan, "member-yearly")}
        }
      ]
    }
  end

  # Google stand-in: the token endpoint, subscriptionsv2 answering `subs`
  # (token → body), and acknowledge (reported back to the test).
  defp stub_play(subs) do
    test_pid = self()

    Req.Test.stub(GooglePlay, fn conn ->
      cond do
        conn.request_path == "/token" ->
          Req.Test.json(conn, %{"access_token" => "ya29.play", "expires_in" => 3600})

        String.ends_with?(conn.request_path, ":cancel") ->
          send(test_pid, {:canceled, conn.request_path})
          Req.Test.json(conn, %{})

        String.ends_with?(conn.request_path, ":acknowledge") ->
          send(test_pid, {:acknowledged, conn.request_path})
          Req.Test.json(conn, %{})

        String.contains?(conn.request_path, "/subscriptionsv2/tokens/") ->
          token = conn.request_path |> String.split("/tokens/") |> List.last() |> URI.decode_www_form()

          case Map.get(subs, token) do
            nil -> conn |> Plug.Conn.put_status(404) |> Req.Test.json(%{"error" => %{"status" => "NOT_FOUND"}})
            body -> Req.Test.json(conn, body)
          end
      end
    end)
  end

  defp rtdn(conn, token) do
    data = Jason.encode!(%{"packageName" => "social.inkwell.app", "subscriptionNotification" => %{"notificationType" => 3, "purchaseToken" => token}})
    post(conn, "/api/billing/google-play/rtdn?token=rtdn-secret", %{"message" => %{"data" => Base.encode64(data)}})
  end

  test "a purchase from the app gives Plus and is acknowledged", %{conn: conn} do
    user = create_user()
    stub_play(%{@token => sub(user.id, "SUBSCRIPTION_STATE_ACTIVE")})

    resp = conn |> log_in_user(user) |> post("/api/billing/google-play", %{purchase_token: @token})
    assert %{"ok" => true, "subscription_tier" => "plus"} = json_response(resp, 200)

    user = Repo.get!(User, user.id)
    assert user.subscription_tier == "plus"
    assert user.subscription_status == "active"
    assert user.google_play_purchase_token == @token
    assert user.google_play_base_plan == "member-yearly"
    assert user.plus_member_since
    assert_received {:acknowledged, path}
    assert path =~ "/purchases/subscriptions/inkwell_plus/tokens/"
    assert Billing.plus_source(user) == "google_play"
  end

  test "a purchase made for another account can't be claimed", %{conn: conn} do
    user = create_user()
    other = create_user()
    stub_play(%{@token => sub(other.id, "SUBSCRIPTION_STATE_ACTIVE")})

    resp = conn |> log_in_user(user) |> post("/api/billing/google-play", %{purchase_token: @token})
    assert json_response(resp, 403)["code"] == "wrong_account"
    assert Repo.get!(User, user.id).subscription_tier != "plus"
  end

  test "another product isn't Plus", %{conn: conn} do
    user = create_user()
    stub_play(%{@token => sub(user.id, "SUBSCRIPTION_STATE_ACTIVE", product: "something_else")})

    resp = conn |> log_in_user(user) |> post("/api/billing/google-play", %{purchase_token: @token})
    assert json_response(resp, 422)["code"] == "wrong_product"
  end

  test "a payment Google is still processing doesn't give Plus yet", %{conn: conn} do
    user = create_user()
    stub_play(%{@token => sub(user.id, "SUBSCRIPTION_STATE_PENDING")})

    resp = conn |> log_in_user(user) |> post("/api/billing/google-play", %{purchase_token: @token})
    assert json_response(resp, 202)["code"] == "pending"
    assert Repo.get!(User, user.id).subscription_tier != "plus"
  end

  test "canceling in Google Play keeps Plus until the paid period ends, then ends it", %{conn: conn} do
    user = create_user()
    stub_play(%{@token => sub(user.id, "SUBSCRIPTION_STATE_ACTIVE")})
    {:ok, _} = GooglePlay.verify(user, @token)

    ends = DateTime.utc_now() |> DateTime.add(10, :day)
    stub_play(%{@token => sub(user.id, "SUBSCRIPTION_STATE_CANCELED", expiry: ends, ack: "ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED")})
    assert response(rtdn(conn, @token), 204)

    user = Repo.get!(User, user.id)
    assert {user.subscription_tier, user.subscription_status} == {"plus", "canceled"}
    assert DateTime.diff(user.subscription_expires_at, ends) |> abs() < 2
    # Still paid up: no second subscription on the website.
    assert Billing.plus_checkout_state(user) == :google_play

    stub_play(%{@token => sub(user.id, "SUBSCRIPTION_STATE_EXPIRED", expiry: DateTime.add(DateTime.utc_now(), -1, :day))})
    assert response(rtdn(build_conn(), @token), 204)
    user = Repo.get!(User, user.id)
    assert user.subscription_tier == "free"
    assert Billing.plus_checkout_state(user) == :allowed
  end

  test "a payment problem: grace period keeps Plus, account hold ends it", %{conn: conn} do
    user = create_user()
    stub_play(%{@token => sub(user.id, "SUBSCRIPTION_STATE_ACTIVE")})
    {:ok, _} = GooglePlay.verify(user, @token)

    stub_play(%{@token => sub(user.id, "SUBSCRIPTION_STATE_IN_GRACE_PERIOD")})
    rtdn(conn, @token)
    assert %{subscription_tier: "plus", subscription_status: "past_due"} = Repo.get!(User, user.id)

    stub_play(%{@token => sub(user.id, "SUBSCRIPTION_STATE_ON_HOLD", expiry: DateTime.add(DateTime.utc_now(), -1, :day))})
    rtdn(build_conn(), @token)
    assert Repo.get!(User, user.id).subscription_tier == "free"
  end

  test "switching plan moves to the new token", %{conn: conn} do
    user = create_user()
    new_token = "play-token-new-" <> String.duplicate("y", 40)
    stub_play(%{@token => sub(user.id, "SUBSCRIPTION_STATE_ACTIVE")})
    {:ok, _} = GooglePlay.verify(user, @token)

    stub_play(%{new_token => sub(user.id, "SUBSCRIPTION_STATE_ACTIVE", plan: "supporter-yearly", linked: @token)})
    rtdn(conn, new_token)

    user = Repo.get!(User, user.id)
    assert user.google_play_purchase_token == new_token
    assert user.google_play_base_plan == "supporter-yearly"
  end

  test "the website won't sell Plus or cancel it for a Google Play member", %{conn: conn} do
    user = create_user()
    stub_play(%{@token => sub(user.id, "SUBSCRIPTION_STATE_ACTIVE")})
    {:ok, _} = GooglePlay.verify(user, @token)

    authed = log_in_user(conn, user)
    resp = post(authed, "/api/billing/checkout", %{})
    assert json_response(resp, 409)["code"] == "google_play"

    resp = post(log_in_user(build_conn(), user), "/api/billing/cancel", %{})
    assert %{"code" => "google_play", "manage_url" => url} = json_response(resp, 409)
    assert url =~ "play.google.com/store/account/subscriptions"

    status = get(log_in_user(build_conn(), user), "/api/billing/status") |> json_response(200)
    assert status["data"]["plus_source"] == "google_play"
    assert status["data"]["google_play"]["account_id"] == user.id
  end

  test "a Google Play subscription ending doesn't take away Plus paid through Square" do
    user = create_user()
    stub_play(%{@token => sub(user.id, "SUBSCRIPTION_STATE_ACTIVE")})
    {:ok, user} = GooglePlay.verify(user, @token)

    {:ok, user} =
      user
      |> User.subscription_changeset(%{square_subscription_id: "SQ1", subscription_tier: "plus", subscription_status: "active"})
      |> Repo.update()

    stub_play(%{@token => sub(user.id, "SUBSCRIPTION_STATE_EXPIRED", expiry: DateTime.add(DateTime.utc_now(), -1, :day))})
    :ok = GooglePlay.refresh(@token)

    user = Repo.get!(User, user.id)
    assert {user.subscription_tier, user.subscription_status} == {"plus", "active"}
    assert is_nil(user.google_play_purchase_token)
  end

  test "deleting the account stops the Google Play subscription", %{conn: conn} do
    user = create_user()
    stub_play(%{"tok-delete-account-1" => sub(user.id, "SUBSCRIPTION_STATE_ACTIVE")})
    conn |> log_in_user(user) |> post("/api/billing/google-play", %{purchase_token: "tok-delete-account-1"}) |> json_response(200)

    user = Repo.get!(User, user.id)
    assert :ok = Inkwell.Billing.cancel_all_subscriptions(user)
    assert_received {:canceled, path}
    assert path =~ "/purchases/subscriptions/inkwell_plus/tokens/tok-delete-account-1:cancel"
  end

  test "notifications need the shared token", %{conn: conn} do
    data = Base.encode64(Jason.encode!(%{"packageName" => "social.inkwell.app"}))
    assert response(post(conn, "/api/billing/google-play/rtdn?token=wrong", %{"message" => %{"data" => data}}), 403)
    assert response(post(build_conn(), "/api/billing/google-play/rtdn", %{"message" => %{"data" => data}}), 403)
  end
end
