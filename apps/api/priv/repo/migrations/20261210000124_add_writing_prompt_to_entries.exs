defmodule Inkwell.Repo.Migrations.AddWritingPromptToEntries do
  use Ecto.Migration

  # The id of the writing prompt an entry was written from (the prompts
  # themselves live in apps/web/src/lib/writing-prompts.ts). Lets a prompt's
  # page list what people wrote from it.
  def change do
    alter table(:entries) do
      add :writing_prompt, :string
    end

    create index(:entries, [:writing_prompt], where: "writing_prompt IS NOT NULL")
  end
end
