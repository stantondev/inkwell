defmodule InkwellWeb.ReviewLoginTest do
  @moduledoc """
  App store reviewers sign in to one account with a code (Inkwell.Auth.ReviewLogin).
  It must never work for any other address, with a wrong code, or when off.
  """
  use InkwellWeb.ConnCase, async: false

  alias Inkwell.Accounts

  @email "review@inkwell.test"
  @code "correct-horse-battery-1"

  setup do
    if :ets.whereis(:rate_limit_buckets) != :undefined do
      :ets.delete_all_objects(:rate_limit_buckets)
    end

    previous = Application.get_env(:inkwell, :review_login)
    Application.put_env(:inkwell, :review_login, %{email: @email, code: @code})
    on_exit(fn -> Application.put_env(:inkwell, :review_login, previous) end)
    :ok
  end

  defp review_login(email, code) do
    build_conn() |> post("/api/auth/review-login", %{email: email, code: code})
  end

  test "the review address asks for a code and sends no email" do
    body =
      build_conn()
      |> post("/api/auth/magic-link", %{email: "Review@Inkwell.test"})
      |> json_response(200)

    assert body["code_login"] == true
    refute Map.has_key?(body, "dev_magic_link")
    refute Map.has_key?(body, "login_session_id")
  end

  test "the right code signs in to an ordinary account, created the first time" do
    body = review_login(@email, @code) |> json_response(200)
    assert is_binary(body["token"])

    user = Accounts.get_user_by_email(@email)
    assert user.subscription_tier in [nil, "free"]
    assert user.role in [nil, "user"]
    assert user.settings["onboarded"] == true

    # Second sign-in reuses the same account.
    review_login(@email, @code) |> json_response(200)
    assert Accounts.get_user_by_email(@email).id == user.id
  end

  test "a wrong code is refused" do
    assert review_login(@email, "wrong-code-123456") |> json_response(401)
    assert Accounts.get_user_by_email(@email) == nil
  end

  test "the code never works for any other address" do
    {:ok, other} =
      Accounts.create_user(%{username: "someone_else", email: "someone@example.com", display_name: "S"})

    assert review_login(other.email, @code) |> json_response(401)
    assert review_login("new@example.com", @code) |> json_response(401)
  end

  test "off when unset or when the code is too short" do
    Application.put_env(:inkwell, :review_login, %{email: @email, code: nil})
    assert review_login(@email, "anything-at-all") |> json_response(401)

    Application.put_env(:inkwell, :review_login, %{email: @email, code: "short"})
    assert review_login(@email, "short") |> json_response(401)

    body =
      build_conn() |> post("/api/auth/magic-link", %{email: @email, terms_accepted: true}) |> json_response(200)

    refute body["code_login"]
  end

  test "a suspended review account can't sign in" do
    review_login(@email, @code) |> json_response(200)
    user = Accounts.get_user_by_email(@email)
    {:ok, _} = Accounts.block_user(user)

    assert review_login(@email, @code) |> json_response(401)
  end
end
