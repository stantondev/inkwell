defmodule InkwellWeb.HiddenPostsTest do
  @moduledoc """
  Four places where a writer's choice of audience wasn't fully honoured
  (found by reading the code, 2026-12-08):

  - a quote reprint kept showing the quoted post after its writer hid it;
  - series pages checked the pen pal relationship backwards;
  - the Posts page could give a circle post an audience circles don't have;
  - the web app kept serving pictures the API had deleted (the API's half of
    that fix, a cheap "is it still there?", is tested here).

  Each is checked for a signed-out reader, a member who isn't a pen pal, a pen
  pal and the writer.
  """
  use InkwellWeb.ConnCase, async: false
  use Oban.Testing, repo: Inkwell.Repo

  import Ecto.Query

  alias Inkwell.Federation.ActivityBuilder
  alias Inkwell.{Journals, Repo, Social}
  alias Inkwell.Journals.Entry

  @title "Zephyrine"
  @words "quokkas at midnight"

  defp conn_for(nil), do: build_conn()
  defp conn_for(user), do: build_conn() |> log_in_user(user)

  # `follower` follows `writer`, accepted, in that direction only: that makes
  # `follower` a pen pal who may read the writer's pen-pals-only posts.
  defp follow(follower, writer),
    do: create_relationship(follower_id: follower.id, following_id: writer.id, status: :accepted)

  defp publish(user, attrs \\ %{}) do
    {:ok, entry} =
      Journals.create_entry(
        Map.merge(
          %{user_id: user.id, title: @title, body_html: "<p>#{@words}</p>", privacy: :public, status: :published},
          attrs
        )
      )

    entry
  end

  defp set(entry, changes) do
    from(e in Entry, where: e.id == ^entry.id) |> Repo.update_all(set: changes)
    Repo.get!(Entry, entry.id)
  end

  defp bulk(user, body), do: conn_for(user) |> post("/api/me/entries/bulk", body)

  describe "a quote of a post its writer has since hidden" do
    setup do
      writer = create_user()
      quoter = create_user()
      pen_pal = create_user()
      stranger = create_user()
      follow(pen_pal, writer)
      # The wrong way round: the writer reads the stranger, not the reverse.
      follow(writer, stranger)
      for reader <- [pen_pal, stranger, writer], do: follow(reader, quoter)

      original = publish(writer)

      quote_id =
        conn_for(quoter)
        |> post("/api/entries/#{original.id}/reprint", %{body_html: "<p>My thoughts on this.</p>"})
        |> json_response(200)
        |> get_in(["data", "id"])

      %{
        writer: writer,
        quoter: quoter,
        pen_pal: pen_pal,
        stranger: stranger,
        original: original,
        quote: Repo.get!(Entry, quote_id)
      }
    end

    defp entry_page(viewer, ctx),
      do:
        conn_for(viewer)
        |> get("/api/users/#{ctx.quoter.username}/entries/#{ctx.quote.slug}")
        |> json_response(200)
        |> Map.fetch!("data")

    defp listed(viewer, path, ctx) do
      conn_for(viewer)
      |> get(path)
      |> json_response(200)
      |> Map.fetch!("data")
      |> Enum.find(&(&1["id"] == ctx.quote.id))
    end

    defp assert_shown(item) do
      assert item["title"] == "RE: #{@title}"
      assert item["quoted_entry"]["title"] == @title
      assert item["quoted_entry"]["body_html"] =~ @words
    end

    defp assert_nothing_of_it(item) do
      assert item, "the quoting post itself should still be there"
      assert item["body_html"] =~ "My thoughts"
      assert item["quoted_entry"] == nil
      assert item["title"] == nil
      # The id stays, so the page can say a quoted post isn't available.
      assert item["quoted_entry_id"]
      refute Jason.encode!(item) =~ @words
    end

    test "while it's public, everyone sees it", ctx do
      for viewer <- [nil, ctx.stranger, ctx.pen_pal, ctx.writer, ctx.quoter], do: assert_shown(entry_page(viewer, ctx))
    end

    test "pen pals only: only pen pals and the writer see it, on every listing", ctx do
      set(ctx.original, privacy: :friends_only)
      profile = "/api/users/#{ctx.quoter.username}/entries"

      assert_nothing_of_it(entry_page(nil, ctx))
      assert_nothing_of_it(listed(nil, profile, ctx))
      assert_nothing_of_it(listed(nil, "/api/explore?source=inkwell", ctx))

      for path <- [profile, "/api/feed", "/api/explore?source=inkwell"] do
        assert_nothing_of_it(listed(ctx.stranger, path, ctx))
        assert_shown(listed(ctx.pen_pal, path, ctx))
        assert_shown(listed(ctx.writer, path, ctx))
      end

      assert_nothing_of_it(entry_page(ctx.stranger, ctx))
      assert_shown(entry_page(ctx.pen_pal, ctx))
      assert_shown(entry_page(ctx.writer, ctx))
      # The person who quoted it is a reader like any other.
      assert_nothing_of_it(entry_page(ctx.quoter, ctx))
    end

    test "private or hidden by moderation: only the writer sees it", ctx do
      for changes <- [[privacy: :private], [privacy: :public, status: :hidden]] do
        set(ctx.original, changes)
        for viewer <- [nil, ctx.stranger, ctx.pen_pal, ctx.quoter], do: assert_nothing_of_it(entry_page(viewer, ctx))
        assert_shown(entry_page(ctx.writer, ctx))
      end
    end

    test "a block hides it too", ctx do
      {:ok, _} = Social.block(ctx.writer.id, ctx.stranger.id)
      assert_nothing_of_it(entry_page(ctx.stranger, ctx))
      assert_shown(entry_page(nil, ctx))
    end

    test "the editor still gives the quoter their own title, so saving can't wipe it", ctx do
      set(ctx.original, privacy: :private)
      data = conn_for(ctx.quoter) |> get("/api/entries/#{ctx.quote.id}") |> json_response(200) |> Map.fetch!("data")
      assert data["title"] == "RE: #{@title}"
      assert data["quoted_entry"] == nil
      refute Jason.encode!(data) =~ @words
    end

    test "the title isn't given away by the older/newer links, search or RSS", ctx do
      later = publish(ctx.quoter, %{title: "Later on", body_html: "<p>Something else.</p>"})
      set(ctx.quote, published_at: DateTime.add(DateTime.utc_now(), -3600, :second))
      older = fn viewer ->
        conn_for(viewer)
        |> get("/api/users/#{ctx.quoter.username}/entries/#{later.slug}")
        |> json_response(200)
        |> get_in(["data", "journal_nav", "older"])
      end

      found = fn viewer ->
        conn_for(viewer) |> get("/api/search?q=thoughts&type=entries") |> json_response(200) |> Map.fetch!("data") |> Enum.find(&(&1["id"] == ctx.quote.id))
      end

      rss = fn path -> build_conn() |> get(path) |> response(200) end
      feeds = ["/api/users/#{ctx.quoter.username}/feed.xml", "/api/explore/feed.xml"]

      assert older.(nil)["title"] == "RE: #{@title}"
      assert found.(nil)["title"] == "RE: #{@title}"
      for path <- feeds, do: assert(rss.(path) =~ "RE: #{@title}")

      set(ctx.original, privacy: :friends_only)

      for viewer <- [nil, ctx.stranger] do
        assert %{"title" => nil, "slug" => slug} = older.(viewer)
        assert slug == ctx.quote.slug
        assert %{"title" => nil} = found.(viewer)
      end

      for viewer <- [ctx.pen_pal, ctx.writer] do
        assert older.(viewer)["title"] == "RE: #{@title}"
        assert found.(viewer)["title"] == "RE: #{@title}"
      end

      for path <- feeds, do: refute(rss.(path) =~ "RE: #{@title}")
    end

    test "Translate doesn't give it away either, from its own id or the quote's title", ctx do
      for {entry, title} <- [{ctx.original, "Céphyrine"}, {ctx.quote, "RE : Céphyrine"}] do
        Repo.insert!(%Inkwell.Translations.ContentTranslation{
          translatable_type: "entry",
          translatable_id: entry.id,
          source_language: "EN",
          target_language: "FR",
          translated_title: title,
          translated_body: "<p>traduit</p>",
          provider: "deepl"
        })
      end

      translate = fn viewer, entry ->
        conn_for(viewer) |> post("/api/translate", %{type: "entry", id: entry.id, target_lang: "FR"})
      end

      assert translate.(ctx.stranger, ctx.original) |> response(200) =~ "Céphyrine"
      set(ctx.original, privacy: :friends_only)

      assert translate.(nil, ctx.original).status == 401
      refute translate.(ctx.stranger, ctx.original) |> response(404) =~ "traduit"
      refute translate.(ctx.stranger, ctx.quote) |> response(200) =~ "Céphyrine"

      for viewer <- [ctx.pen_pal, ctx.writer], entry <- [ctx.original, ctx.quote],
          do: assert(translate.(viewer, entry) |> response(200) =~ "Céphyrine")
    end

    test "the fediverse copy links and names it only while it's public", ctx do
      article = fn -> ActivityBuilder.build_article(Repo.get!(Entry, ctx.quote.id), ctx.quoter) end

      before = article.()
      assert before["quoteUri"] == ActivityBuilder.entry_ap_url(ctx.original)
      assert before["name"] == "RE: #{@title}"

      for changes <- [[privacy: :friends_only], [privacy: :private], [privacy: :public, status: :hidden]] do
        set(ctx.original, changes)
        hidden = article.()
        for key <- ~w(quoteUri quoteUrl _misskey_quote name), do: refute(Map.has_key?(hidden, key))
        refute Jason.encode!(hidden) =~ ctx.original.id
        refute Jason.encode!(hidden) =~ "RE: "
        refute hidden["content"] =~ @title
        assert hidden["content"] =~ "My thoughts"
      end
    end
  end

  describe "the reprint preview" do
    setup do
      writer = create_user()
      pen_pal = create_user()
      stranger = create_user()
      follow(pen_pal, writer)
      %{writer: writer, pen_pal: pen_pal, stranger: stranger}
    end

    defp preview(viewer, entry), do: conn_for(viewer) |> get("/api/entries/#{entry.id}/quote-preview")

    test "gives text only to people who can read the post", ctx do
      entry = publish(ctx.writer, %{privacy: :friends_only})
      assert preview(nil, entry).status == 401
      refute preview(ctx.stranger, entry) |> response(404) =~ @title
      assert preview(ctx.pen_pal, entry) |> json_response(200) |> get_in(["data", "title"]) == @title
      assert preview(ctx.writer, entry) |> json_response(200) |> get_in(["data", "title"]) == @title
    end

    test "a draft can't be previewed, quoted or reprinted by anyone else", ctx do
      {:ok, draft} =
        Journals.create_draft(%{"user_id" => ctx.writer.id, "title" => @title, "body_html" => "<p>#{@words}</p>", "privacy" => "public"})

      for reader <- [ctx.stranger, ctx.pen_pal] do
        refute preview(reader, draft) |> response(404) =~ @title
        refute conn_for(reader) |> post("/api/entries/#{draft.id}/reprint", %{body_html: "<p>Hm.</p>"}) |> response(403) =~ @title
        conn_for(reader) |> post("/api/entries/#{draft.id}/reprint/toggle") |> response(403)
      end

      assert preview(ctx.writer, draft) |> json_response(200)
      refute Repo.exists?(from e in Entry, where: e.quoted_entry_id == ^draft.id)
    end
  end

  describe "series pages" do
    test "show pen-pals-only parts to the writer's pen pals, not to people the writer follows" do
      writer = create_user()
      pen_pal = create_user()
      followed_by_writer = create_user()
      stranger = create_user()
      blocked = create_user()
      follow(pen_pal, writer)
      follow(writer, followed_by_writer)
      {:ok, _} = Social.block(writer.id, blocked.id)

      {:ok, series} = Journals.create_series(%{"user_id" => writer.id, "title" => "Letters home"})
      publish(writer, %{title: "Part one", series_id: series.id, series_order: 1})
      publish(writer, %{title: "Part two", series_id: series.id, series_order: 2, privacy: :friends_only})
      publish(writer, %{title: "Part three", series_id: series.id, series_order: 3, privacy: :private})

      titles = fn viewer ->
        conn_for(viewer)
        |> get("/api/users/#{writer.username}/series/#{series.slug}")
        |> json_response(200)
        |> get_in(["data", "entries"])
        |> Enum.map(& &1["title"])
      end

      assert titles.(nil) == ["Part one"]
      assert titles.(stranger) == ["Part one"]
      assert titles.(followed_by_writer) == ["Part one"]
      assert titles.(pen_pal) == ["Part one", "Part two"]
      assert titles.(writer) == ["Part one", "Part two", "Part three"]
      assert titles.(blocked) == []
    end
  end

  describe "changing who can read circle posts from the Posts page" do
    setup do
      writer = create_user()
      old = NaiveDateTime.add(NaiveDateTime.utc_now(), -30 * 86_400, :second)
      from(u in Inkwell.Accounts.User, where: u.id == ^writer.id) |> Repo.update_all(set: [inserted_at: old])
      writer = Repo.get!(Inkwell.Accounts.User, writer.id)
      member = create_user()
      pen_pal = create_user()
      follow(pen_pal, writer)

      circle =
        conn_for(writer)
        |> post("/api/circles", %{name: "Workshop", category: "writing_craft", description: "Drafts."})
        |> json_response(201)
        |> Map.fetch!("data")

      conn_for(member) |> post("/api/circles/#{circle["id"]}/join") |> json_response(200)

      %{
        writer: writer,
        member: member,
        pen_pal: pen_pal,
        members_only: publish(writer, %{title: "For the circle", privacy: :circle, circle_id: circle["id"]}),
        public_in_circle: publish(writer, %{title: "Open in the circle", circle_id: circle["id"]}),
        plain: publish(writer, %{title: "Just my journal"})
      }
    end

    test "pen pals or private: circle posts are left as they were, and the answer says which", ctx do
      ids = [ctx.members_only.id, ctx.public_in_circle.id, ctx.plain.id]

      for privacy <- ["friends_only", "private"] do
        body = bulk(ctx.writer, %{action: "update_privacy", entry_ids: ids, privacy: privacy}) |> json_response(200)
        assert body["count"] == 1
        assert Enum.sort(body["skipped_circle_ids"]) == Enum.sort([ctx.members_only.id, ctx.public_in_circle.id])

        assert Repo.get!(Entry, ctx.plain.id).privacy == String.to_existing_atom(privacy)
        assert Repo.get!(Entry, ctx.members_only.id).privacy == :circle
        assert Repo.get!(Entry, ctx.public_in_circle.id).privacy == :public
      end

      # Nobody gained or lost a circle post; the other one is now private.
      can = fn entry, viewer -> Journals.viewable_by?(Repo.get!(Entry, entry.id), viewer) end
      assert for(v <- [nil, ctx.pen_pal, ctx.member, ctx.writer], do: can.(ctx.members_only, v)) == [false, false, true, true]
      assert for(v <- [nil, ctx.pen_pal, ctx.member, ctx.writer], do: can.(ctx.public_in_circle, v)) == [true, true, true, true]
      assert for(v <- [nil, ctx.pen_pal, ctx.member, ctx.writer], do: can.(ctx.plain, v)) == [false, false, false, true]
    end

    test "a skipped public circle post isn't deleted from the fediverse", ctx do
      Oban.Testing.with_testing_mode(:manual, fn ->
        bulk(ctx.writer, %{action: "update_privacy", entry_ids: [ctx.public_in_circle.id, ctx.plain.id], privacy: "private"})
        |> json_response(200)

        deletes =
          all_enqueued(worker: Inkwell.Federation.Workers.FanOutWorker)
          |> Enum.filter(&(&1.args["action"] == "delete"))
          |> Enum.map(& &1.args["entry_ap_id"])

        assert deletes == [ctx.plain.ap_id]
      end)
    end

    test "public is allowed for circle posts", ctx do
      body = bulk(ctx.writer, %{action: "update_privacy", entry_ids: [ctx.members_only.id], privacy: "public"}) |> json_response(200)
      assert %{"count" => 1, "skipped_circle_ids" => []} = body
      assert Repo.get!(Entry, ctx.members_only.id).privacy == :public
    end

    test "someone else's circle post is still refused", ctx do
      bulk(ctx.member, %{action: "update_privacy", entry_ids: [ctx.members_only.id], privacy: "private"}) |> json_response(403)
    end
  end

  describe "asking whether a picture still exists" do
    @png Base.decode64!("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==")

    test "304 while it's there, 404 once it's deleted, for every reader" do
      writer = create_user()
      pen_pal = create_user()
      follow(pen_pal, writer)
      {:ok, image} = Inkwell.Images.store(writer.id, @png, filename: "dot.png")

      ask = fn viewer, tag ->
        conn_for(viewer) |> put_req_header("if-none-match", tag) |> get("/api/images/#{image.id}")
      end

      readers = [nil, create_user(), pen_pal, writer]
      etag = build_conn() |> get("/api/images/#{image.id}") |> get_resp_header("etag") |> List.first()
      assert etag == ~s("#{image.id}")

      for reader <- readers do
        assert ask.(reader, etag) |> response(304) == ""
        assert ask.(reader, ~s("something-else")) |> response(200) == @png
      end

      Repo.delete!(image)
      for reader <- readers, do: assert(ask.(reader, etag).status == 404)
    end
  end
end
