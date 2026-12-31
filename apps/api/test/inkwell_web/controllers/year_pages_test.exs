defmodule InkwellWeb.YearPagesTest do
  @moduledoc """
  The New Year page: kept as a private entry, listed for its writer alone,
  shared as a separate entry, and brought back at the end of the year to the
  people who asked.
  """
  use InkwellWeb.ConnCase, async: false

  import Ecto.Query

  alias Inkwell.Accounts.{Notification, User}
  alias Inkwell.Journals.Entry
  alias Inkwell.{Repo, YearPages}
  alias Inkwell.Workers.YearPageWorker

  defp create(user, attrs) do
    body = "<p>I make time for my sister #{System.unique_integer([:positive])}</p>"

    build_conn()
    |> log_in_user(user)
    |> post("/api/entries", Map.merge(%{title: "My page for 2027", body_html: body, privacy: "private"}, attrs))
    |> json_response(201)
    |> get_in(["data", "id"])
  end

  defp kept(user, attrs \\ %{}), do: create(user, Map.merge(%{writing_prompt: "my-year-2027"}, attrs))

  defp ask(user, value \\ true) do
    build_conn() |> log_in_user(user) |> patch("/api/me", %{settings: %{year_page_note: value}}) |> json_response(200)
    Repo.get!(User, user.id)
  end

  defp pages(user), do: build_conn() |> log_in_user(user) |> get("/api/me/year-pages") |> json_response(200) |> Map.fetch!("data")

  defp notes(user), do: Repo.all(from n in Notification, where: n.user_id == ^user.id and n.type == :year_page)

  test "a member finds their own pages, kept and shared, and nobody else's" do
    user = create_user()
    other = create_user()
    keep = kept(user)
    share = create(user, %{writing_prompt: "new-year-2027", privacy: "public", title: "What I want from 2027"})
    create(user, %{writing_prompt: "w-the-kitchen-table"})
    create(user, %{writing_prompt: "new-year-soon"})
    kept(other)

    assert [%{"id" => ^share, "kept" => false, "year" => 2027}, %{"id" => ^keep, "kept" => true} = page] = pages(user)
    assert page["privacy"] == "private"
    assert page["path"] =~ "/#{user.username}/"
    assert build_conn() |> get("/api/me/year-pages") |> json_response(401)
  end

  test "the kept page is private, and its prompt never lists it even if it's made public" do
    user = create_user()
    id = kept(user)
    slug = Repo.get!(Entry, id).slug
    seen = get(build_conn(), "/api/users/#{user.username}/entries/#{slug}")
    assert seen.status in [403, 404]

    build_conn() |> log_in_user(user) |> patch("/api/entries/#{id}", %{privacy: "public"}) |> json_response(200)
    listed = build_conn() |> get("/api/explore", %{prompt: "my-year-2027"}) |> json_response(200)
    refute listed["pagination"]["prompt"] == "my-year-2027"
    assert build_conn() |> get("/api/writing-prompts/my-year-2027") |> json_response(404)
  end

  test "pages people share are listed together" do
    user = create_user()
    id = create(user, %{writing_prompt: "new-year-2027", privacy: "public"})
    create(user, %{writing_prompt: "new-year-2027", privacy: "friends_only"})
    ids = build_conn() |> get("/api/explore", %{prompt: "new-year-2027"}) |> json_response(200) |> Map.fetch!("data") |> Enum.map(& &1["id"])
    assert ids == [id]
  end

  test "December 31 brings a page back once, only to those who asked" do
    asked = create_user() |> ask()
    old = kept(asked)
    Repo.update_all(from(e in Entry, where: e.id == ^old), set: [inserted_at: ~U[2026-12-01 00:00:00.000000Z]])
    id = kept(asked)

    declined = create_user() |> ask(false)
    kept(declined)
    silent = create_user()
    kept(silent)
    blocked = create_user() |> ask()
    kept(blocked)
    Repo.update_all(from(u in User, where: u.id == ^blocked.id), set: [blocked_at: DateTime.utc_now()])

    assert YearPages.due(2027) == [{asked.id, id}]

    YearPageWorker.enqueue_all(~D[2027-12-31])
    assert [%{target_id: ^id, data: %{"year" => 2027, "entry_path" => path}}] = notes(asked)
    assert path =~ "/#{asked.username}/"
    assert notes(declined) == [] and notes(silent) == [] and notes(blocked) == []

    # The second run, on January 1, finds it already done.
    assert YearPages.bring_back(asked.id, id, 2027) == :skipped
    assert length(notes(asked)) == 1
  end

  test "January 1 looks for the year that has just closed" do
    assert YearPages.closing_year(~D[2027-12-31]) == 2027
    assert YearPages.closing_year(~D[2028-01-01]) == 2027
  end

  test "the email says when it was written and never what was written" do
    user = create_user(%{display_name: "Ana"})
    entry = Repo.get!(Entry, kept(user))
    {subject, body} = YearPages.email_content(user, %{entry | published_at: ~U[2026-12-31 23:10:00.000000Z]}, 2027)
    assert subject == "Your page for 2027"
    assert body =~ "On December 31, 2026" and body =~ entry.slug and body =~ "2028"
    refute body =~ "sister"
  end

  test "a page deleted during the year isn't brought back" do
    user = create_user() |> ask()
    id = kept(user)
    build_conn() |> log_in_user(user) |> delete("/api/entries/#{id}")
    assert YearPages.due(2027) == []
    assert YearPages.bring_back(user.id, id, 2027) == :skipped
  end
end
