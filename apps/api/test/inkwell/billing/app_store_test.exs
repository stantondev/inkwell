defmodule Inkwell.Billing.AppStoreTest do
  use InkwellWeb.ConnCase, async: false

  alias Inkwell.Accounts.User
  alias Inkwell.Billing.AppStore
  alias Inkwell.Repo
  import Inkwell.Factory

  @product "social.inkwell.plus.member_yearly"

  # A certificate chain shaped like Apple's: root → intermediate (with
  # Apple's intermediate marker) → leaf (with the signing marker).
  defp chain(opts \\ []) do
    ext = fn oid -> {:Extension, oid, false, <<5, 0>>} end
    inter_ext = if opts[:no_markers], do: [], else: [ext.({1, 2, 840, 113_635, 100, 6, 2, 1})]
    leaf_ext = if opts[:no_markers], do: [], else: [ext.({1, 2, 840, 113_635, 100, 6, 11, 1})]

    data =
      :public_key.pkix_test_data(%{
        root: [key: {:namedCurve, :secp256r1}, digest: :sha256],
        intermediates: [[key: {:namedCurve, :secp256r1}, digest: :sha256, extensions: inter_ext]],
        peer: [key: {:namedCurve, :secp256r1}, digest: :sha256, extensions: leaf_ext]
      })

    [root, inter | _] = data[:cacerts]
    %{root: root, inter: inter, leaf: data[:cert], key: JOSE.JWK.from_key(:public_key.der_decode(:ECPrivateKey, elem(data[:key], 1)))}
  end

  defp sign(c, payload) do
    x5c = Enum.map([c.leaf, c.inter, c.root], &Base.encode64/1)
    {_, jws} = JOSE.JWS.sign(c.key, Jason.encode!(payload), %{"alg" => "ES256", "x5c" => x5c}) |> JOSE.JWS.compact()
    jws
  end

  defp tx(user, overrides \\ %{}) do
    now = System.system_time(:millisecond)

    Map.merge(
      %{
        "bundleId" => "social.inkwell.app",
        "productId" => @product,
        "originalTransactionId" => "2000000111",
        "transactionId" => "2000000111",
        "appAccountToken" => user.id,
        "expiresDate" => now + 365 * 86_400_000,
        "environment" => "Production",
        "type" => "Auto-Renewable Subscription"
      },
      overrides
    )
  end

  setup do
    c = chain()
    Application.put_env(:inkwell, :app_store_roots, [c.root])
    on_exit(fn -> Application.delete_env(:inkwell, :app_store_roots) end)
    %{c: c}
  end

  test "a purchase from the app becomes Plus", %{conn: conn, c: c} do
    user = create_user()

    resp = conn |> log_in_user(user) |> post("/api/billing/app-store", %{signed_transaction: sign(c, tx(user))})
    assert %{"ok" => true, "subscription_tier" => "plus"} = json_response(resp, 200)

    user = Repo.get!(User, user.id)
    assert user.subscription_status == "active"
    assert user.app_store_original_transaction_id == "2000000111"
    assert user.app_store_product_id == @product
    assert Inkwell.Billing.plus_source(user) == "app_store"
    assert Inkwell.Billing.plus_checkout_state(user) == :app_store
  end

  test "a purchase made for another account can't be claimed", %{conn: conn, c: c} do
    buyer = create_user()
    other = create_user()

    resp = conn |> log_in_user(other) |> post("/api/billing/app-store", %{signed_transaction: sign(c, tx(buyer))})
    assert json_response(resp, 403)["code"] == "wrong_account"
    assert Repo.get!(User, other.id).subscription_tier != "plus"
  end

  test "anything not signed by Apple's chain is refused", %{conn: conn} do
    user = create_user()
    stranger = chain()

    resp = conn |> log_in_user(user) |> post("/api/billing/app-store", %{signed_transaction: sign(stranger, tx(user))})
    assert json_response(resp, 422)["code"] == "invalid"
    assert Repo.get!(User, user.id).subscription_tier != "plus"
  end

  test "a chain without Apple's markers is refused" do
    c = chain(no_markers: true)
    Application.put_env(:inkwell, :app_store_roots, [c.root])
    user = create_user()
    assert {:error, :invalid} = AppStore.verify(user, sign(c, tx(user)))
  end

  test "a tampered payload is refused", %{c: c} do
    user = create_user()
    [h, _p, s] = String.split(sign(c, tx(user)), ".")
    forged = Base.url_encode64(Jason.encode!(tx(user, %{"productId" => @product, "expiresDate" => 9_999_999_999_999})), padding: false)
    assert {:error, :invalid} = AppStore.verify(user, Enum.join([h, forged, s], "."))
  end

  test "another app's or product's purchase is refused", %{c: c} do
    user = create_user()
    assert {:error, :wrong_app} = AppStore.verify(user, sign(c, tx(user, %{"bundleId" => "com.example.app"})))
    assert {:error, :wrong_product} = AppStore.verify(user, sign(c, tx(user, %{"productId" => "something_else"})))
  end

  describe "notifications from Apple" do
    defp notify(conn, c, type, tx, renewal) do
      data = %{"bundleId" => "social.inkwell.app", "environment" => "Production", "signedTransactionInfo" => sign(c, tx)}
      data = if renewal, do: Map.put(data, "signedRenewalInfo", sign(c, renewal)), else: data
      payload = %{"notificationType" => type, "notificationUUID" => Ecto.UUID.generate(), "data" => data}
      post(conn, "/api/billing/app-store/notifications", %{signedPayload: sign(c, payload)})
    end

    setup %{c: c} do
      user = create_user()
      {:ok, user} = AppStore.verify(user, sign(c, tx(user)))
      %{user: user}
    end

    test "turning off renewal keeps Plus until the paid year ends", %{conn: conn, c: c, user: user} do
      t = tx(user)
      assert response(notify(conn, c, "DID_CHANGE_RENEWAL_STATUS", t, %{"autoRenewStatus" => 0}), 200)

      user = Repo.get!(User, user.id)
      assert user.subscription_tier == "plus"
      assert user.subscription_status == "canceled"
      assert DateTime.to_unix(user.subscription_expires_at, :millisecond) == t["expiresDate"]
    end

    test "a failed renewal in Apple's grace period stays Plus, past due", %{conn: conn, c: c, user: user} do
      now = System.system_time(:millisecond)
      t = tx(user, %{"expiresDate" => now - 60_000})
      renewal = %{"autoRenewStatus" => 1, "gracePeriodExpiresDate" => now + 6 * 86_400_000}
      assert response(notify(conn, c, "DID_FAIL_TO_RENEW", t, renewal), 200)

      user = Repo.get!(User, user.id)
      assert {user.subscription_tier, user.subscription_status} == {"plus", "past_due"}
    end

    test "expiry and refunds end Plus", %{conn: conn, c: c, user: user} do
      now = System.system_time(:millisecond)
      assert response(notify(conn, c, "EXPIRED", tx(user, %{"expiresDate" => now - 60_000}), %{"autoRenewStatus" => 0}), 200)
      assert Repo.get!(User, user.id).subscription_tier == "free"

      user = Repo.get!(User, user.id)
      {:ok, _} = AppStore.verify(user, sign(c, tx(user)))
      assert response(notify(conn, c, "REFUND", tx(user, %{"revocationDate" => now}), nil), 200)
      assert Repo.get!(User, user.id).subscription_tier == "free"
    end

    test "a renewal finds its member by the subscription", %{conn: conn, c: c, user: user} do
      user |> User.subscription_changeset(%{subscription_tier: "free", subscription_status: "canceled"}) |> Repo.update!()
      t = tx(user, %{"appAccountToken" => nil, "transactionId" => "2000000999"})
      assert response(notify(conn, c, "DID_RENEW", t, %{"autoRenewStatus" => 1}), 200)
      assert Repo.get!(User, user.id).subscription_status == "active"
    end

    test "a forged notification changes nothing", %{conn: conn, user: user} do
      stranger = chain()
      now = System.system_time(:millisecond)
      resp = notify(conn, stranger, "EXPIRED", tx(user, %{"expiresDate" => now - 60_000}), nil)
      assert response(resp, 200)
      assert Repo.get!(User, user.id).subscription_tier == "plus"
    end
  end

  test "website checkout is refused for an App Store member", %{conn: conn, c: c} do
    user = create_user()
    {:ok, user} = AppStore.verify(user, sign(c, tx(user)))
    resp = conn |> log_in_user(user) |> post("/api/billing/checkout", %{})
    assert json_response(resp, 409)["code"] == "app_store"
  end

  test "the server API token is ES256 for App Store Connect" do
    jwk = JOSE.JWK.generate_key({:ec, "P-256"})
    {_, pem} = JOSE.JWK.to_pem(jwk)
    {:ok, jwt} = AppStore.api_token(%{issuer_id: "issuer-1", key_id: "KEYID12345", private_key: pem}, 1_800_000_000)
    assert {true, %JOSE.JWT{fields: claims}, %JOSE.JWS{fields: header}} = JOSE.JWT.verify_strict(JOSE.JWK.to_public(jwk), ["ES256"], jwt)
    assert claims["aud"] == "appstoreconnect-v1"
    assert claims["bid"] == "social.inkwell.app"
    assert claims["iss"] == "issuer-1"
    assert header["kid"] == "KEYID12345"
  end
end
