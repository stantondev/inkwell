defmodule Inkwell.Import.Parsers.GenericJsonShapesTest do
  @moduledoc """
  Exports from platforms we don't have a dedicated importer for (Pika and
  the like): the posts can sit anywhere in the file and the fields use
  many different names.
  """
  use ExUnit.Case, async: true

  alias Inkwell.Import.Markdown
  alias Inkwell.Import.Parsers.{AutoDetect, GenericJson, InkwellJson}

  test "finds posts nested under an unfamiliar key" do
    json =
      Jason.encode!(%{
        "blog" => %{"name" => "Kerri's blog", "url" => "https://example.com"},
        "data" => [
          %{"title" => "One", "body" => "<p>First</p>", "published_at" => "2024-03-01T10:00:00Z"},
          %{"title" => "Two", "body" => "<p>Second</p>", "published_at" => "2024-03-02T10:00:00Z"}
        ]
      })

    {:ok, entries} = GenericJson.parse(json)
    assert Enum.map(entries, & &1.title) == ["One", "Two"]
    assert hd(entries).published_at == ~U[2024-03-01 10:00:00Z]
  end

  test "prefers posts over pages when both are exported" do
    json =
      Jason.encode!(%{
        "blog" => %{
          "pages" => [%{"title" => "About", "content" => "About me"}],
          "posts" => [
            %{"title" => "A post", "content" => "Words"},
            %{"title" => "Another", "content" => "More words"}
          ]
        }
      })

    {:ok, entries} = GenericJson.parse(json)
    assert Enum.map(entries, & &1.title) == ["A post", "Another"]
  end

  test "doesn't mistake each post's comments for the posts" do
    comments = for i <- 1..10, do: %{"author" => "r#{i}", "body" => "Nice one"}

    json =
      Jason.encode!(%{
        "export" => %{
          "things" => [
            %{"title" => "Post", "body" => "Text", "comments" => comments},
            %{"title" => "Post 2", "body" => "Text", "comments" => comments}
          ]
        }
      })

    {:ok, entries} = GenericJson.parse(json)
    assert length(entries) == 2
    assert hd(entries).title == "Post"
  end

  test "reads WordPress REST-style nested fields" do
    json =
      Jason.encode!([
        %{
          "title" => %{"rendered" => "Tom &amp; Jerry&#8217;s day"},
          "content" => %{"rendered" => "<p>Hello</p>"},
          "date" => "2023-05-04T09:00:00",
          "status" => "publish"
        }
      ])

    {:ok, [entry]} = GenericJson.parse(json)
    assert entry.title == "Tom & Jerry’s day"
    assert entry.body_html == "<p>Hello</p>"
    assert entry.published_at == ~U[2023-05-04 09:00:00Z]
    refute entry.was_draft
  end

  test "reads camelCase keys, Markdown bodies, tag objects and timestamps" do
    json =
      Jason.encode!(%{
        "posts" => [
          %{
            "Title" => "Markdown post",
            "bodyMarkdown" => "## A heading\n\nSome **bold** and a [link](https://example.com).\n\n- one\n- two",
            "publishedAt" => 1_700_000_000_000,
            "tags" => [%{"name" => "life"}, %{"slug" => "garden"}, 7],
            "isDraft" => true
          }
        ]
      })

    {:ok, [entry]} = GenericJson.parse(json)
    assert entry.title == "Markdown post"
    assert entry.body_html =~ "<h2>A heading</h2>"
    assert entry.body_html =~ "<strong>bold</strong>"
    assert entry.body_html =~ ~s(<a href="https://example.com">link</a>)
    assert entry.body_html =~ "<ul><li>one</li><li>two</li></ul>"
    assert entry.tags == ["life", "garden", "7"]
    assert entry.published_at == ~U[2023-11-14 22:13:20Z]
    assert entry.was_draft
  end

  test "prefers the HTML body when both HTML and Markdown are exported" do
    json =
      Jason.encode!([%{"title" => "T", "markdown" => "**md**", "html" => "<p><b>html</b></p>"}])

    {:ok, [entry]} = GenericJson.parse(json)
    assert entry.body_html == "<p><b>html</b></p>"
  end

  test "a plain-text body that is clearly Markdown is converted" do
    json = Jason.encode!([%{"title" => "T", "body" => "# Big\n\nText with *emphasis*."}])
    {:ok, [entry]} = GenericJson.parse(json)
    assert entry.body_html =~ "<h2>Big</h2>"
    assert entry.body_html =~ "<em>emphasis</em>"
  end

  test "says what it found when there are no posts" do
    json = Jason.encode!(%{"settings" => %{"theme" => "dark"}, "subscribers" => [%{"email" => "a@b.c"}]})
    assert {:error, msg} = GenericJson.parse(json)
    assert msg =~ "couldn't find any posts"
    assert msg =~ "settings"
    assert msg =~ "subscribers"
  end

  test "choosing Inkwell JSON for another platform's file still works" do
    json = Jason.encode!(%{"data" => %{"posts" => [%{"title" => "Hi", "content" => "There"}]}})
    {:ok, [entry]} = InkwellJson.parse(json)
    assert entry.title == "Hi"
  end

  test "auto-detect reads it too" do
    json = Jason.encode!(%{"blog" => %{"articles" => [%{"headline" => "Hi", "text" => "There"}]}})
    {:ok, [entry]} = AutoDetect.parse(json)
    assert entry.title == "Hi"
    assert entry.body_html == "<p>There</p>"
  end

  describe "Markdown.to_html/1" do
    test "covers what blog posts use" do
      html =
        Markdown.to_html("""
        ---
        title: Front matter is dropped
        ---
        # Title

        A line
        that wraps, with `code <b>` and ~~old~~ text.

        > Quoted
        > words

        1. first
        2. second

        ```
        <raw> & code
        ```

        ---

        ![A cat](https://example.com/cat.jpg) and a < b
        """)

      refute html =~ "Front matter"
      assert html =~ "<h2>Title</h2>"
      assert html =~ "<p>A line that wraps, with <code>code &lt;b&gt;</code> and <s>old</s> text.</p>"
      assert html =~ "<blockquote><p>Quoted words</p></blockquote>"
      assert html =~ "<ol><li>first</li><li>second</li></ol>"
      assert html =~ "<pre><code>&lt;raw&gt; &amp; code</code></pre>"
      assert html =~ "<hr>"
      assert html =~ ~s(<img src="https://example.com/cat.jpg" alt="A cat">)
      assert html =~ "a &lt; b"
    end

    test "blank input is nil" do
      assert Markdown.to_html("  \n ") == nil
      assert Markdown.to_html(nil) == nil
    end
  end
end
