defmodule InkwellWeb.CrawlerVisitsTest do
  @moduledoc """
  A page view queues work for the next reader (counts, a link preview). A crawler's page view doesn't, and otherwise gets the same page.
  """
  use InkwellWeb.ConnCase, async: false
  use Oban.Testing, repo: Inkwell.Repo

  alias Inkwell.Federation.RemoteEntry
  alias Inkwell.Workers.{LinkPreviewWorker, RefreshEngagementWorker}

  @all [RefreshEngagementWorker, LinkPreviewWorker]
  @browser "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36"
  @googlebot "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"

  setup do
    Application.put_env(:inkwell, :refresh_fediverse_counts, true)
    on_exit(fn -> Application.put_env(:inkwell, :refresh_fediverse_counts, false) end)

    actor = create_remote_actor(%{})

    post =
      Repo.insert!(%RemoteEntry{
        ap_id: "#{actor.ap_id}/statuses/#{System.unique_integer([:positive])}",
        body_html: ~s(<p>Worth a read, about the sea and the people who live beside it all year: <a href="https://news.example/story">story</a></p>),
        remote_actor_id: actor.id,
        published_at: DateTime.utc_now(),
        reply_count: 2
      })

    %{post: post}
  end

  # Opens Explore and the post; returns the workers that queued.
  defp visit(post, headers, user \\ nil) do
    Oban.Testing.with_testing_mode(:manual, fn ->
      pages =
        for path <- ["/api/explore?source=fediverse", "/api/remote-entries/#{post.id}"] do
          conn = Enum.reduce(headers, build_conn(), fn {k, v}, c -> put_req_header(c, k, v) end)
          conn = if user, do: log_in_user(conn, user), else: conn
          conn |> get(path) |> json_response(200)
        end

      queued =
        for w <- @all, all_enqueued(worker: w) != [], do: w

      {queued, pages}
    end)
  end

  test "a reader's visit queues the work", %{post: post} do
    # What our web server sends for a reader, and a browser on its own.
    assert {@all, [_, page]} = visit(post, [{"user-agent", "node"}])
    assert page["enriching_preview"]
  end

  test "a browser's does too", %{post: post} do
    assert {@all, _} = visit(post, [{"user-agent", @browser}])
  end

  test "no user agent isn't taken for a crawler", %{post: post} do
    assert {@all, _} = visit(post, [])
  end

  test "a crawler's queues nothing and still gets the pages", %{post: post} do
    for headers <- [[{"user-agent", "node"}, {"x-inkwell-crawler", "1"}], [{"user-agent", @googlebot}]] do
      assert {[], [explore, page]} = visit(post, headers)
      assert Enum.any?(explore["data"], &(&1["id"] == post.id))
      assert page["data"]["id"] == post.id
      # Otherwise the page would wait for something that isn't coming.
      refute page["enriching_preview"]
    end
  end

  test "a signed-in member is never treated as one", %{post: post} do
    assert {@all, _} = visit(post, [{"x-inkwell-crawler", "1"}], create_user())
  end
end
