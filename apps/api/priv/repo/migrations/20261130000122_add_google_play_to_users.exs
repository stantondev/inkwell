defmodule Inkwell.Repo.Migrations.AddGooglePlayToUsers do
  use Ecto.Migration

  # Plus bought inside the Android app through Google Play Billing.
  # The purchase token is Google's id for the subscription (it changes when
  # someone switches plan); the base plan says which one (member-yearly…).
  def change do
    alter table(:users) do
      add :google_play_purchase_token, :text
      add :google_play_base_plan, :string
    end

    create unique_index(:users, [:google_play_purchase_token])
  end
end
