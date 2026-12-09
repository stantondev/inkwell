defmodule Inkwell.Import.Parsers.GenericJson do
  @moduledoc """
  Parser for JSON exports from other blogging platforms.

  Every platform lays its export out differently, so this doesn't expect a
  fixed shape. It looks through the whole file for the list that holds the
  posts (a top-level array, a known key like "posts", or a list nested under
  "data", "blog" or anything else), then reads each post's fields by the
  usual names, in snake_case or camelCase, as plain values or nested like
  WordPress's `{"rendered": "..."}`. Bodies can be HTML, Markdown or plain
  text.
  """

  @behaviour Inkwell.Import.Parser

  alias Inkwell.Import.{Markdown, Parser}

  # Keys that usually hold the posts. "pages" is a last resort: on most
  # platforms those are the About/Now pages, not writing.
  @post_list_keys ~w(entries posts articles items stories notes blog_posts records)
  @weak_list_keys ~w(pages)

  @title_keys ~w(title name heading headline subject)
  @html_keys ~w(body_html content_html html html_content rendered_content content_rendered html_body)
  @markdown_keys ~w(body_markdown content_markdown markdown body_md content_md md raw_markdown markdown_content)
  @text_keys ~w(body content text post_content body_text content_text description)
  @date_keys ~w(published_at publish_date published_date published post_date date pub_date created_at created date_created posted_at updated_at)
  @tag_keys ~w(tags categories labels keywords topics)

  # How far into nested objects to look for the post list.
  @max_depth 6

  @impl true
  def parse(data) when is_binary(data) do
    case Jason.decode(strip_bom(data)) do
      {:ok, root} when is_list(root) or is_map(root) ->
        case find_posts(root) do
          {:ok, items} ->
            {:ok, items |> Enum.map(&parse_entry/1) |> Enum.reject(&empty_entry?/1)}

          :none ->
            {:error, nothing_found_message(root)}
        end

      {:ok, _} ->
        {:error, "Invalid JSON: expected an array or object with entries/posts key"}

      {:error, %Jason.DecodeError{} = e} ->
        {:error, "Invalid JSON: #{Exception.message(e)}"}
    end
  end

  # ── Finding the list of posts ──

  defp find_posts(root) when is_list(root) do
    maps = Enum.filter(root, &is_map/1)

    # A bare array of objects is the list of posts, unless they're all
    # wrappers around it (e.g. [{"blog": {...}, "posts": [...]}]).
    if maps != [] and Enum.any?(maps, &entry_like?/1) do
      {:ok, maps}
    else
      search(root)
    end
  end

  defp find_posts(root) when is_map(root) do
    known =
      Enum.find_value(@post_list_keys, fn key ->
        case Map.get(root, key) do
          list when is_list(list) and list != [] -> Enum.filter(list, &is_map/1)
          _ -> nil
        end
      end)

    if known not in [nil, []] and Enum.any?(known, &entry_like?/1),
      do: {:ok, known},
      else: search(root)
  end

  defp search(root) do
    candidates = collect(root, nil, 0, [])

    case Enum.max_by(candidates, &rank/1, fn -> nil end) do
      nil -> :none
      {_key, items, _depth} -> {:ok, items}
    end
  end

  # Every list of objects that looks like posts, with the key it sat under.
  defp collect(_value, _key, depth, acc) when depth > @max_depth, do: acc

  defp collect(list, key, depth, acc) when is_list(list) do
    maps = Enum.filter(list, &is_map/1)

    if maps != [] and Enum.any?(maps, &post_like?/1) do
      # Don't look inside the posts themselves: their comments would
      # otherwise compete with them.
      [{key, maps, depth} | acc]
    else
      Enum.reduce(maps, acc, &collect(&1, key, depth + 1, &2))
    end
  end

  defp collect(map, _key, depth, acc) when is_map(map) do
    Enum.reduce(map, acc, fn {k, v}, acc -> collect(v, normalize_key(k), depth + 1, acc) end)
  end

  defp collect(_value, _key, _depth, acc), do: acc

  # Prefer lists under a posts-like key, then lists whose items have titles
  # (comments don't), then the longest, then the shallowest.
  defp rank({key, items, depth}) do
    key_rank =
      cond do
        key in @post_list_keys -> 2
        key in @weak_list_keys -> 0
        true -> 1
      end

    titled = Enum.count(items, &(field(normalize(&1), @title_keys) != nil))
    title_share = round(titled / length(items) * 10)

    {key_rank, title_share, Enum.count(items, &post_like?/1), -depth}
  end

  defp post_like?(map) when is_map(map), do: map |> normalize() |> body() != nil
  defp post_like?(_), do: false

  # Where a list is clearly the posts (a bare array, or under "posts"), a
  # title alone is enough. Deeper in the file we need a body, or lists of
  # tags and authors (which have names) would look like posts.
  defp entry_like?(map) when is_map(map) do
    m = normalize(map)
    body(m) != nil or field(m, @title_keys) != nil
  end

  defp entry_like?(_), do: false

  defp nothing_found_message(root) do
    keys =
      case root do
        %{} = m -> m |> Map.keys() |> Enum.take(12) |> Enum.join(", ")
        _ -> ""
      end

    base =
      "We couldn't find any posts in this JSON file. We look for a list of posts that each have a body (content, body, html or markdown)."

    if keys == "", do: base, else: base <> " This file's top-level keys are: #{keys}."
  end

  # ── Reading one post ──

  defp parse_entry(raw) do
    m = normalize(raw)

    %{
      title: m |> field(@title_keys) |> clean_title(),
      body_html: body(m),
      mood: field(m, ~w(mood feeling current_mood)),
      music: field(m, ~w(music song track audio current_music)),
      tags: parse_tags(m),
      published_at: parse_date(m),
      was_draft: draft?(m)
    }
  end

  defp empty_entry?(entry), do: is_nil(entry.body_html) and is_nil(entry.title)

  defp body(m) do
    cond do
      html = field(m, @html_keys) ->
        html

      md = field(m, @markdown_keys) ->
        Markdown.to_html(md)

      text = field(m, @text_keys) ->
        cond do
          Regex.match?(~r/<[a-z][\s\S]*>/i, text) -> text
          Markdown.looks_like?(text) -> Markdown.to_html(text)
          true -> Parser.ensure_html(text)
        end

      true ->
        nil
    end
  end

  # First non-blank value among the keys. A value can be a plain string or
  # an object holding one ({"rendered": ...}, {"html": ...}, {"raw": ...}).
  defp field(m, keys) do
    Enum.find_value(keys, fn key -> m |> Map.get(key) |> text_value() end)
  end

  defp text_value(value) when is_binary(value) do
    if String.trim(value) == "", do: nil, else: value
  end

  defp text_value(%{} = value) do
    Enum.find_value(~w(rendered html value raw text markdown), fn k -> text_value(Map.get(value, k)) end)
  end

  defp text_value(_), do: nil

  # Titles shouldn't carry markup (WordPress's rendered titles do).
  defp clean_title(nil), do: nil

  defp clean_title(title) do
    title
    |> String.replace(~r/<[^>]*>/, "")
    |> String.replace("&amp;", "&")
    |> String.replace(~r/&#0?39;|&#8217;|&rsquo;/, "’")
    |> String.replace(~r/&quot;|&#8220;|&#8221;/, "\"")
    |> String.trim()
    |> case do
      "" -> nil
      t -> t
    end
  end

  defp parse_tags(m) do
    Enum.find_value(@tag_keys, [], fn key ->
      case Map.get(m, key) do
        list when is_list(list) and list != [] ->
          list |> Enum.map(&tag_name/1) |> Enum.reject(&is_nil/1)

        str when is_binary(str) and str != "" ->
          str |> String.split(~r/[,;]/) |> Enum.map(&String.trim/1) |> Enum.reject(&(&1 == ""))

        _ ->
          nil
      end
    end)
  end

  defp tag_name(tag) when is_binary(tag), do: text_value(String.trim(tag))
  defp tag_name(tag) when is_number(tag), do: to_string(tag)
  defp tag_name(%{} = tag), do: field(normalize(tag), ~w(name title label slug tag))
  defp tag_name(_), do: nil

  defp parse_date(m) do
    Enum.find_value(@date_keys, fn key ->
      case Map.get(m, key) do
        n when is_integer(n) and n > 100_000_000_000 -> from_unix(div(n, 1000))
        n when is_integer(n) and n > 100_000_000 -> from_unix(n)
        s when is_binary(s) -> Parser.parse_datetime(s)
        %{} = v -> v |> text_value() |> Parser.parse_datetime()
        _ -> nil
      end
    end)
  end

  defp from_unix(seconds) do
    case DateTime.from_unix(seconds) do
      {:ok, dt} -> dt
      _ -> nil
    end
  end

  defp draft?(m) do
    status = (Map.get(m, "status") || Map.get(m, "state") || "") |> to_string() |> String.downcase()

    cond do
      status in ["draft", "drafted", "unpublished"] -> true
      Map.get(m, "is_published") in [false, "false"] -> true
      Map.get(m, "published") in [false, "false"] -> true
      Map.get(m, "draft") in [true, "true"] -> true
      Map.get(m, "is_draft") in [true, "true"] -> true
      true -> false
    end
  end

  # ── Keys ──

  # "publishedAt", "Published-At" and "published_at" all read the same.
  defp normalize(map) do
    Enum.reduce(map, %{}, fn {k, v}, acc -> Map.put_new(acc, normalize_key(k), v) end)
  end

  defp normalize_key(k) when is_binary(k) do
    k
    |> String.replace(~r/([a-z0-9])([A-Z])/, "\\1_\\2")
    |> String.replace(~r/[\s\-]+/, "_")
    |> String.downcase()
  end

  defp normalize_key(k), do: to_string(k)

  defp strip_bom(<<0xEF, 0xBB, 0xBF, rest::binary>>), do: rest
  defp strip_bom(data), do: data
end
