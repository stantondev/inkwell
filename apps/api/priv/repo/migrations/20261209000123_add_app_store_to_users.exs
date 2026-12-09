defmodule Inkwell.Repo.Migrations.AddAppStoreToUsers do
  use Ecto.Migration

  # Plus bought inside the iPhone app through Apple's in-app purchase. The
  # original transaction id is Apple's id for the subscription (it stays the
  # same through renewals and plan changes); the product says which plan.
  def change do
    alter table(:users) do
      add :app_store_original_transaction_id, :string
      add :app_store_product_id, :string
    end

    create unique_index(:users, [:app_store_original_transaction_id])
  end
end
