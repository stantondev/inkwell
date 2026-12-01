defmodule Inkwell.Auth.ReviewLogin do
  @moduledoc """
  Sign-in for app store reviewers.

  Google Play (and later Apple) review every app with a login using an account
  we hand them. Inkwell signs people in by emailed link, which a reviewer
  can't receive. So one address, set by `APP_REVIEW_EMAIL`, signs in with a
  fixed code (`APP_REVIEW_CODE`) instead of an email: the sign-in page asks
  for the code when that address is entered.

  Only that one address, never any other account. Off unless both are set,
  and a code shorter than 12 characters switches it off too. The account is
  an ordinary member (no admin, no Plus). Unset the two settings to turn it
  off; a session already handed out ends when the account is signed out or
  its tokens are revoked.
  """

  import Ecto.Query, warn: false

  alias Inkwell.Accounts
  alias Inkwell.Accounts.User
  alias Inkwell.Repo

  @min_code_length 12

  @doc "The review address, lowercased, when review sign-in is on."
  def email do
    case Application.get_env(:inkwell, :review_login) do
      %{email: email, code: code} when is_binary(email) and is_binary(code) ->
        if String.length(code) >= @min_code_length, do: normalize(email), else: nil

      _ ->
        nil
    end
  end

  def enabled?, do: not is_nil(email())

  @doc "Is this the review address (and is review sign-in on)?"
  def review_email?(email) when is_binary(email) do
    case email() do
      nil -> false
      review -> normalize(email) == review
    end
  end

  def review_email?(_), do: false

  @doc """
  The review account, when `email` is the review address and `code` is right.
  Creates the account the first time.
  """
  def sign_in(email, code) when is_binary(email) and is_binary(code) do
    expected = (Application.get_env(:inkwell, :review_login) || %{})[:code]

    if review_email?(email) and is_binary(expected) and
         Plug.Crypto.secure_compare(String.trim(code), expected) do
      account()
    else
      :error
    end
  end

  def sign_in(_, _), do: :error

  defp account do
    review = email()

    case Accounts.get_user_by_email(review) do
      %User{blocked_at: nil} = user ->
        {:ok, user}

      %User{} ->
        # Suspended accounts never sign in, review or not.
        :error

      nil ->
        with {:ok, user} <-
               Accounts.create_user(%{
                 email: review,
                 username: available_username(),
                 display_name: "App review"
               }),
             {:ok, user} <- Accounts.set_terms_accepted(user) do
          user
          |> Ecto.Changeset.change(
            settings:
              Map.merge(user.settings || %{}, %{
                "onboarded" => true,
                "guidelines_accepted" => true
              })
          )
          |> Repo.update()
        else
          _ -> :error
        end
    end
  end

  defp available_username do
    Enum.find(["app_review", "app_review_1", "app_review_2"], fn name ->
      not Repo.exists?(from(u in User, where: fragment("lower(?)", u.username) == ^name))
    end) || "app_review_#{System.unique_integer([:positive])}"
  end

  defp normalize(email), do: email |> String.trim() |> String.downcase()
end
