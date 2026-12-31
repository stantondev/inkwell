defmodule Inkwell.Billing.StorePayment do
  @moduledoc "One payment made through the App Store or Google Play. See `Inkwell.Billing.StorePayments`."

  use Ecto.Schema
  import Ecto.Changeset

  @primary_key {:id, :binary_id, autogenerate: true}
  @foreign_key_type :binary_id
  @timestamps_opts [type: :utc_datetime_usec]

  schema "store_payments" do
    field :store, :string
    field :transaction_id, :string
    field :plan, :string
    field :amount_cents, :integer
    field :net_cents, :integer
    field :paid_at, :utc_datetime_usec
    field :paid_through, :utc_datetime_usec
    field :refunded_at, :utc_datetime_usec

    belongs_to :user, Inkwell.Accounts.User

    timestamps()
  end

  def changeset(payment, attrs) do
    payment
    |> cast(attrs, [:store, :transaction_id, :plan, :amount_cents, :net_cents, :paid_at, :paid_through, :user_id])
    |> validate_required([:store, :transaction_id, :amount_cents, :net_cents, :paid_at])
    |> validate_inclusion(:store, ["app_store", "google_play"])
  end
end
