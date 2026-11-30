defmodule InkwellWeb.EmailNotificationController do
  use InkwellWeb, :controller

  alias Inkwell.Repo
  alias Inkwell.Accounts.User

  require Logger

  @token_max_age 86_400 * 365  # 1 year

  @doc """
  One-click unsubscribe (RFC 8058). With `list=weekly` it turns off only the
  weekly reading email (`Inkwell.ReadingDigest`); otherwise every
  notification email.
  """
  def unsubscribe(conn, %{"token" => token, "list" => "weekly"}) do
    with user_id when is_binary(user_id) <- Inkwell.ReadingDigest.verify_unsubscribe_token(token),
         %User{} = user <- Repo.get(User, user_id) do
      Inkwell.ReadingDigest.turn_off(user)
      Logger.info("[ReadingDigest] User #{user_id} turned off the weekly email via link")
    end

    json(conn, %{ok: true, message: "You won't get the weekly email anymore."})
  end

  def unsubscribe(conn, %{"token" => token}) do
    case Phoenix.Token.verify(InkwellWeb.Endpoint, "email_unsub", token, max_age: @token_max_age) do
      {:ok, user_id} ->
        case Repo.get(User, user_id) do
          nil ->
            conn
            |> put_status(200)
            |> json(%{ok: true, message: "Unsubscribed"})

          user ->
            settings = Map.merge(user.settings || %{}, %{"email_notifications_disabled" => true})

            user
            |> Ecto.Changeset.change(%{settings: settings})
            |> Repo.update()

            Logger.info("[EmailNotification] User #{user_id} unsubscribed via email link")

            conn
            |> put_status(200)
            |> json(%{ok: true, message: "You have been unsubscribed from email notifications."})
        end

      {:error, _reason} ->
        conn
        |> put_status(200)
        |> json(%{ok: true, message: "Unsubscribed"})
    end
  end
end
