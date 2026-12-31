defmodule Inkwell.YearPages do
  @moduledoc """
  The New Year page (`/new-year`): once a year a member looks back, lets
  things go, and writes what they want from the year ahead.

  There is no table for it. The page a member keeps is an ordinary private
  journal entry whose `writing_prompt` is `my-year-<year>`, so privacy, the
  editor, export and deletion are the ones every entry has. What they choose
  to show others is a second entry with the prompt `new-year-<year>`, which
  is what `/prompts/new-year-<year>` lists.

  **What people let go of is never sent here.** It is written and burned in
  the browser; there is no field for it and there must never be one.

  On December 31 of that year, everyone who asked for it
  (`settings["year_page_note"] == true`) gets one notification and one email
  with a link to their page (`Workers.YearPageWorker`). Never its words.
  """
  import Ecto.Query

  alias Inkwell.{Accounts, Email, Repo}
  alias Inkwell.Accounts.{Notification, User}
  alias Inkwell.Billing.Trials
  alias Inkwell.Journals.Entry

  @kept "my-year-"
  @shared "new-year-"

  def kept_prompt(year), do: "#{@kept}#{year}"
  def shared_prompt(year), do: "#{@shared}#{year}"

  @doc "The kept page's prompt marks it for its writer; it never lists entries for anyone else."
  def kept_prompt?(id), do: is_binary(id) and Regex.match?(~r/\Amy-year-\d{4}\z/, id)

  @doc "A member's own New Year entries, kept and shared, newest first."
  def list(user_id) do
    Repo.all(
      from e in Entry,
        where: e.user_id == ^user_id,
        where: fragment("? ~ '^(my|new)-year-[0-9]{4}$'", e.writing_prompt),
        where: e.status in [:draft, :published],
        order_by: [desc: e.inserted_at],
        limit: 40
    )
  end

  @doc """
  The year whose pages come back on `date`: this year's on December 31, last
  year's on January 1 (the second run, in case the first was missed).
  """
  def closing_year(%Date{month: 1, year: year}), do: year - 1
  def closing_year(%Date{year: year}), do: year

  @doc "Who asked to have their page for `year` brought back: `[{user_id, entry_id}]`, one page each, the newest."
  def due(year) do
    prompt = kept_prompt(year)

    Repo.all(
      from e in Entry,
        join: u in User,
        on: u.id == e.user_id,
        where: e.writing_prompt == ^prompt and e.status in [:draft, :published],
        where: is_nil(u.blocked_at) and fragment("?->>'year_page_note' = 'true'", u.settings),
        distinct: e.user_id,
        order_by: [asc: e.user_id, desc: e.inserted_at],
        select: {e.user_id, e.id}
    )
  end

  @doc "Brings one page back: a notification, and an email where we can send one. Once per page."
  def bring_back(user_id, entry_id, year) do
    with %User{blocked_at: nil} = user <- Repo.get(User, user_id),
         %Entry{user_id: ^user_id} = entry <- Repo.get(Entry, entry_id),
         false <- told?(user_id, entry_id) do
      Accounts.create_notification(%{
        user_id: user_id,
        type: :year_page,
        target_type: "entry",
        target_id: entry_id,
        data: %{"year" => year, "entry_path" => path(user, entry)}
      })

      if Trials.emailable?(user) do
        {subject, body} = email_content(user, entry, year)
        Email.send_announcement(user, subject, body)
      end

      :ok
    else
      _ -> :skipped
    end
  end

  defp told?(user_id, entry_id) do
    Repo.exists?(from n in Notification, where: n.user_id == ^user_id and n.type == :year_page and n.target_id == ^entry_id)
  end

  @doc false
  def path(%User{} = user, %Entry{slug: slug}) when is_binary(slug), do: "/#{user.username}/#{slug}"
  def path(_user, %Entry{id: id}), do: "/editor?edit=#{id}"

  @doc false
  def email_content(%User{} = user, %Entry{} = entry, year) do
    written = Calendar.strftime(entry.published_at || entry.inserted_at, "%B %-d, %Y")

    body = """
    Hi #{user.display_name || user.username},

    On #{written} you sat down and wrote what you wanted from #{year}. You asked us to bring that page back when the year was closing, so here it is:
    #{Inkwell.Instance.frontend_url()}#{path(user, entry)}

    When you've read it, there's a fresh page for #{year + 1}:
    #{Inkwell.Instance.frontend_url()}/new-year

    Inkwell
    """

    {"Your page for #{year}", body}
  end
end
