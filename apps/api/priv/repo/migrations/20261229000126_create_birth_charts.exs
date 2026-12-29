defmodule Inkwell.Repo.Migrations.CreateBirthCharts do
  use Ecto.Migration

  def change do
    # A member's birth chart as worked out in their own browser: positions in
    # the zodiac only. The birth date, time and place are never sent or kept.
    create table(:birth_charts, primary_key: false) do
      add :id, :binary_id, primary_key: true
      add :user_id, references(:users, type: :binary_id, on_delete: :delete_all), null: false
      add :chart, :map, null: false
      # "only_me" | "pen_pals" | "everyone": who sees the card on the profile
      add :visibility, :string, size: 20, null: false, default: "only_me"
      # Which parts the card shows (Inkwell.Astrology.card_parts/0)
      add :show, {:array, :string}, null: false, default: []

      timestamps(type: :utc_datetime_usec)
    end

    create unique_index(:birth_charts, [:user_id])
  end
end
