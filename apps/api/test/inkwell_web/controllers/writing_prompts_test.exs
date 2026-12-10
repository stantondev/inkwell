defmodule InkwellWeb.WritingPromptsTest do
  @moduledoc """
  An entry can remember the writing prompt it was written from
  (`entries.writing_prompt`, an id from the web app's prompt library), and a
  prompt's public entries can be listed and counted.
  """
  use InkwellWeb.ConnCase, async: false

  alias Inkwell.Journals.Entry
  alias Inkwell.{Repo, Social}

  # Each body is different: the API refuses the same text twice in a minute.
  defp create(user, attrs) do
    body = "<p>hi there #{System.unique_integer([:positive])}</p>"

    build_conn()
    |> log_in_user(user)
    |> post("/api/entries", Map.merge(%{title: "Hello", body_html: body, privacy: "public"}, attrs))
    |> json_response(201)
    |> get_in(["data", "id"])
  end

  defp patch_entry(user, id, attrs),
    do: build_conn() |> log_in_user(user) |> patch("/api/entries/#{id}", attrs) |> json_response(200)

  defp listed(prompt, conn \\ build_conn()) do
    conn |> get("/api/explore", %{prompt: prompt}) |> json_response(200) |> Map.fetch!("data") |> Enum.map(& &1["id"])
  end

  defp counted(prompt, conn \\ build_conn()) do
    conn |> get("/api/writing-prompts/#{prompt}") |> json_response(200) |> get_in(["data", "entries"])
  end

  test "a draft keeps its prompt through saves and publishing, and it's returned" do
    user = create_user()
    id = create(user, %{status: "draft", writing_prompt: "w-the-kitchen-table"})
    assert Repo.get!(Entry, id).writing_prompt == "w-the-kitchen-table"

    # A save that doesn't mention it keeps it.
    patch_entry(user, id, %{title: "Renamed"})
    assert Repo.get!(Entry, id).writing_prompt == "w-the-kitchen-table"

    build_conn() |> log_in_user(user) |> post("/api/entries/#{id}/publish", %{}) |> json_response(200)
    entry = Repo.get!(Entry, id)
    assert entry.status == :published
    assert entry.writing_prompt == "w-the-kitchen-table"

    body = build_conn() |> log_in_user(user) |> get("/api/entries/#{id}") |> json_response(200)
    assert body["data"]["writing_prompt"] == "w-the-kitchen-table"
  end

  test "a blank value clears it, on drafts and on published entries" do
    user = create_user()
    draft = create(user, %{status: "draft", writing_prompt: "a-first-job"})
    patch_entry(user, draft, %{writing_prompt: ""})
    assert Repo.get!(Entry, draft).writing_prompt == nil

    published = create(user, %{writing_prompt: "a-first-job"})
    assert Repo.get!(Entry, published).writing_prompt == "a-first-job"
    patch_entry(user, published, %{writing_prompt: nil})
    assert Repo.get!(Entry, published).writing_prompt == nil
  end

  test "a value that isn't shaped like a prompt id is dropped, and the entry still saves" do
    user = create_user()

    for bad <- ["Not An Id", "<script>", String.duplicate("a", 61), "-leading", 42] do
      id = create(user, %{writing_prompt: bad})
      assert Repo.get!(Entry, id).writing_prompt == nil
    end
  end

  test "a prompt's entries: public and published only, and the count agrees" do
    writer = create_user()
    other = create_user()

    mine = create(writer, %{writing_prompt: "w-the-kitchen-table"})
    theirs = create(other, %{writing_prompt: "w-the-kitchen-table"})
    _private = create(other, %{writing_prompt: "w-the-kitchen-table", privacy: "private"})
    _draft = create(other, %{writing_prompt: "w-the-kitchen-table", status: "draft"})
    _warned = create(other, %{writing_prompt: "w-the-kitchen-table", sensitive: true, content_warning: "x"})
    _another_prompt = create(other, %{writing_prompt: "a-first-job"})
    _no_prompt = create(other, %{})

    assert Enum.sort(listed("w-the-kitchen-table")) == Enum.sort([mine, theirs])
    assert counted("w-the-kitchen-table") == 2
    assert counted("nobody-wrote-this") == 0
    assert listed("nobody-wrote-this") == []
  end

  test "someone you've blocked isn't listed or counted for you" do
    reader = create_user()
    writer = create_user()
    blocked = create_user()

    kept = create(writer, %{writing_prompt: "w-the-kitchen-table"})
    _hidden = create(blocked, %{writing_prompt: "w-the-kitchen-table"})
    {:ok, _} = Social.block(reader.id, blocked.id)

    conn = fn -> build_conn() |> log_in_user(reader) end
    assert listed("w-the-kitchen-table", conn.()) == [kept]
    assert counted("w-the-kitchen-table", conn.()) == 1
    assert counted("w-the-kitchen-table") == 2
  end

  test "a malformed prompt id is not found, and is ignored as an Explore filter" do
    assert build_conn() |> get("/api/writing-prompts/Not%20An%20Id") |> json_response(404)

    user = create_user()
    id = create(user, %{})
    assert id in listed("Not An Id")
  end
end
