defmodule Inkwell.Repo.Migrations.AddSignupAppToUsers do
  use Ecto.Migration

  # Which Inkwell app (ios / android) an account was created in, if any.
  # Set once at signup from the app's user agent (Inkwell.Growth).
  def change do
    alter table(:users) do
      add :signup_app, :string
    end
  end
end
