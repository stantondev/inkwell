defmodule Inkwell.Import.Markdown do
  @moduledoc """
  A small Markdown-to-HTML converter for imported posts.

  Covers what blog exports use: headings, paragraphs, emphasis, links,
  images, lists, blockquotes, code and rules. It isn't a full CommonMark
  implementation. Everything it produces is cleaned again by
  `Inkwell.HtmlSanitizer` when the entry is saved, so raw HTML inside the
  Markdown is passed through rather than escaped.
  """

  @doc "Convert Markdown text to HTML. Returns nil for blank input."
  def to_html(nil), do: nil

  def to_html(text) when is_binary(text) do
    text = text |> String.replace("\r\n", "\n") |> strip_front_matter()

    if String.trim(text) == "" do
      nil
    else
      text
      |> String.split("\n")
      |> blocks([])
      |> Enum.join("\n")
    end
  end

  @doc """
  True when plain text looks like Markdown (headings, links, emphasis,
  lists or fenced code), so it's worth converting rather than just
  wrapping in paragraphs.
  """
  def looks_like?(text) when is_binary(text) do
    Regex.match?(~r/^\s{0,3}\#{1,6}\s+\S/m, text) or
      Regex.match?(~r/\[[^\]\n]+\]\([^)\s]+\)/, text) or
      Regex.match?(~r/\*\*[^*\n]+\*\*/, text) or
      Regex.match?(~r/^\s{0,3}```/m, text) or
      Regex.match?(~r/^\s{0,3}>\s/m, text) or
      Regex.match?(~r/^\s{0,3}[-*+]\s+\S.*\n\s{0,3}[-*+]\s+\S/m, text)
  end

  def looks_like?(_), do: false

  # A leading YAML front matter block (--- ... ---) isn't part of the post.
  defp strip_front_matter("---\n" <> rest = text) do
    case String.split(rest, ~r/\n---\s*(\n|$)/, parts: 2) do
      [_front, body] -> body
      _ -> text
    end
  end

  defp strip_front_matter(text), do: text

  # ── Blocks ──

  defp blocks([], acc), do: Enum.reverse(acc)

  defp blocks([line | rest] = lines, acc) do
    trimmed = String.trim(line)

    cond do
      trimmed == "" ->
        blocks(rest, acc)

      String.starts_with?(trimmed, "```") or String.starts_with?(trimmed, "~~~") ->
        fence = String.slice(trimmed, 0, 3)
        {code, rest} = Enum.split_while(rest, &(not String.starts_with?(String.trim(&1), fence)))
        rest = Enum.drop(rest, 1)
        blocks(rest, ["<pre><code>#{escape(Enum.join(code, "\n"))}</code></pre>" | acc])

      Regex.match?(~r/^\s{0,3}(\#{1,6})\s+/, line) ->
        [_, hashes, title] = Regex.run(~r/^\s{0,3}(\#{1,6})\s+(.*?)\s*#*\s*$/, line)
        level = min(max(String.length(hashes), 2), 3)
        blocks(rest, ["<h#{level}>#{inline(title)}</h#{level}>" | acc])

      Regex.match?(~r/^\s{0,3}([-*_])(\s*\1){2,}\s*$/, line) ->
        blocks(rest, ["<hr>" | acc])

      Regex.match?(~r/^\s{0,3}>/, line) ->
        {quoted, rest} = Enum.split_while(lines, &Regex.match?(~r/^\s{0,3}>/, &1))
        inner = quoted |> Enum.map(&Regex.replace(~r/^\s{0,3}>\s?/, &1, "")) |> blocks([])
        blocks(rest, ["<blockquote>#{Enum.join(inner, "\n")}</blockquote>" | acc])

      Regex.match?(~r/^\s{0,3}[-*+]\s+/, line) ->
        {items, rest} = list_items(lines, ~r/^\s{0,3}[-*+]\s+/)
        blocks(rest, ["<ul>#{items}</ul>" | acc])

      Regex.match?(~r/^\s{0,3}\d+[.)]\s+/, line) ->
        {items, rest} = list_items(lines, ~r/^\s{0,3}\d+[.)]\s+/)
        blocks(rest, ["<ol>#{items}</ol>" | acc])

      block_html?(trimmed) ->
        {html, rest} = Enum.split_while(lines, &(String.trim(&1) != ""))
        blocks(rest, [Enum.join(html, "\n") | acc])

      true ->
        {para, rest} = Enum.split_while(lines, &paragraph_line?/1)
        text = para |> Enum.map(&String.trim/1) |> Enum.join("\n")
        text = Regex.replace(~r/ {2,}\n/, text, "<br>")
        blocks(rest, ["<p>#{inline(String.replace(text, "\n", " "))}</p>" | acc])
    end
  end

  defp paragraph_line?(line) do
    String.trim(line) != "" and
      not Regex.match?(~r/^\s{0,3}(\#{1,6}\s|>|[-*+]\s|\d+[.)]\s|```|~~~)/, line)
  end

  defp list_items(lines, marker) do
    {items, rest} =
      Enum.split_while(lines, fn l ->
        Regex.match?(marker, l) or (String.trim(l) != "" and Regex.match?(~r/^\s{2,}\S/, l))
      end)

    html =
      items
      |> Enum.chunk_while(
        [],
        fn l, acc ->
          if Regex.match?(marker, l) and acc != [],
            do: {:cont, Enum.reverse(acc), [l]},
            else: {:cont, [l | acc]}
        end,
        fn
          [] -> {:cont, []}
          acc -> {:cont, Enum.reverse(acc), []}
        end
      )
      |> Enum.map(fn [first | more] ->
        text =
          [Regex.replace(marker, first, "") | Enum.map(more, &String.trim/1)]
          |> Enum.join(" ")

        "<li>#{inline(text)}</li>"
      end)
      |> Enum.join()

    {html, rest}
  end

  defp block_html?(line),
    do: Regex.match?(~r/^<(p|div|figure|table|iframe|video|audio|img|blockquote|ul|ol|h[1-6]|pre|section)\b/i, line)

  # ── Inline ──

  defp inline(text) do
    {text, codes} = pull_code(text)

    text
    |> escape_stray()
    |> then(&Regex.replace(~r/!\[([^\]]*)\]\(\s*([^)\s]+)(?:\s+"([^"]*)")?\s*\)/, &1, fn _, alt, src, _ ->
      ~s(<img src="#{attr(src)}" alt="#{attr(alt)}">)
    end))
    |> then(&Regex.replace(~r/\[([^\]]+)\]\(\s*([^)\s]+)(?:\s+"([^"]*)")?\s*\)/, &1, fn _, label, href, _ ->
      ~s(<a href="#{attr(href)}">#{label}</a>)
    end))
    |> then(&Regex.replace(~r/<(https?:\/\/[^\s>]+)>/, &1, ~s(<a href="\\1">\\1</a>)))
    |> then(&Regex.replace(~r/(\*\*|__)(?=\S)(.+?)(?<=\S)\1/, &1, "<strong>\\2</strong>"))
    |> then(&Regex.replace(~r/(?<![\w*])\*(?=\S)([^*\n]+?)(?<=\S)\*(?!\*)/, &1, "<em>\\1</em>"))
    |> then(&Regex.replace(~r/(?<![\w_])_(?=\S)([^_\n]+?)(?<=\S)_(?![\w_])/, &1, "<em>\\1</em>"))
    |> then(&Regex.replace(~r/~~(?=\S)(.+?)(?<=\S)~~/, &1, "<s>\\1</s>"))
    |> put_code(codes)
  end

  # Inline code is set aside first so nothing inside it is formatted.
  defp pull_code(text) do
    Regex.scan(~r/`([^`\n]+)`/, text)
    |> Enum.with_index()
    |> Enum.reduce({text, []}, fn {[whole, code], i}, {t, codes} ->
      {String.replace(t, whole, "\u0000#{i}\u0000", global: false), [{i, code} | codes]}
    end)
  end

  defp put_code(text, codes) do
    Enum.reduce(codes, text, fn {i, code}, t ->
      String.replace(t, "\u0000#{i}\u0000", "<code>#{escape(code)}</code>")
    end)
  end

  # Keep real HTML tags (Markdown allows them); escape a "<" that isn't one,
  # like "a < b", so the sanitizer doesn't swallow the rest of the line.
  defp escape_stray(text), do: Regex.replace(~r/<(?![a-zA-Z\/!]|https?:)/, text, "&lt;")

  defp escape(text) do
    text |> String.replace("&", "&amp;") |> String.replace("<", "&lt;") |> String.replace(">", "&gt;")
  end

  defp attr(value), do: value |> String.replace("&", "&amp;") |> String.replace("\"", "&quot;")
end
