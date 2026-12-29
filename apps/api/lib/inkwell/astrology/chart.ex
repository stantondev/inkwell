defmodule Inkwell.Astrology.Chart do
  @moduledoc "A member's stored birth chart (positions only) and who may see its card."
  use Ecto.Schema
  import Ecto.Changeset

  @primary_key {:id, :binary_id, autogenerate: true}
  @foreign_key_type :binary_id

  schema "birth_charts" do
    field :chart, :map
    field :visibility, :string, default: "only_me"
    field :show, {:array, :string}, default: []
    belongs_to :user, Inkwell.Accounts.User

    timestamps(type: :utc_datetime_usec)
  end

  def changeset(row, attrs) do
    row
    |> cast(attrs, [:user_id, :chart, :visibility, :show])
    |> validate_required([:user_id, :chart, :visibility])
    |> validate_inclusion(:visibility, ~w[only_me pen_pals everyone])
    |> unique_constraint(:user_id)
  end
end
