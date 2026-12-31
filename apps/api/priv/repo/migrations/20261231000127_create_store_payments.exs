defmodule Inkwell.Repo.Migrations.CreateStorePayments do
  use Ecto.Migration

  # One row per payment made through the App Store or Google Play, so
  # /transparency can count that money. (Square keeps its own list; the
  # stores don't give us one.)
  def up do
    create table(:store_payments, primary_key: false) do
      add :id, :binary_id, primary_key: true
      add :store, :string, null: false
      add :transaction_id, :string, null: false
      add :user_id, references(:users, type: :binary_id, on_delete: :nilify_all)
      add :plan, :string
      add :amount_cents, :integer, null: false
      add :net_cents, :integer, null: false
      add :paid_at, :utc_datetime_usec, null: false
      add :paid_through, :utc_datetime_usec
      add :refunded_at, :utc_datetime_usec

      timestamps(type: :utc_datetime_usec)
    end

    create unique_index(:store_payments, [:store, :transaction_id])
    create index(:store_payments, [:user_id])

    flush()

    # App Store members who joined before this table existed. The first
    # transaction of a subscription carries the subscription's own id, so
    # Apple sending it again won't add a second row. 30% is Apple's fee.
    execute("""
    INSERT INTO store_payments
      (id, store, transaction_id, user_id, plan, amount_cents, net_cents, paid_at, paid_through, inserted_at, updated_at)
    SELECT gen_random_uuid(), 'app_store', m.transaction_id, m.user_id, m.plan, m.cents, round(m.cents * 0.70), m.paid_at,
           m.paid_at + (CASE WHEN m.plan LIKE '%-yearly' THEN interval '1 year' ELSE interval '1 month' END), now(), now()
    FROM (
      SELECT u.app_store_original_transaction_id AS transaction_id,
             u.id AS user_id,
             replace(replace(u.app_store_product_id, 'social.inkwell.plus.', ''), '_', '-') AS plan,
             CASE u.app_store_product_id
               WHEN 'social.inkwell.plus.member_monthly' THEN 500
               WHEN 'social.inkwell.plus.member_yearly' THEN 5000
               WHEN 'social.inkwell.plus.supporter_monthly' THEN 1000
               WHEN 'social.inkwell.plus.supporter_yearly' THEN 10000
             END AS cents,
             u.plus_member_since AS paid_at
      FROM users u
      WHERE u.app_store_original_transaction_id IS NOT NULL
        AND u.app_store_product_id LIKE 'social.inkwell.plus.%'
        AND u.subscription_tier = 'plus'
        AND u.subscription_status = 'active'
        AND u.plus_member_since IS NOT NULL
    ) m
    WHERE m.cents IS NOT NULL
    """)
  end

  def down do
    drop table(:store_payments)
  end
end
