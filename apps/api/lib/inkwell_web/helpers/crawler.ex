defmodule InkwellWeb.Helpers.Crawler do
  @moduledoc """
  Is this page view a crawler's?

  Opening a fediverse post, Explore or an entry's footnotes also queues
  background work for the next reader: fresh counts, replies, a link preview,
  current profile pictures. A crawler opening hundreds of pages in a minute
  queued hundreds of downloads nobody was waiting for (2026-12-27, just before
  the API ran out of memory), so its visits read what we have and start nothing.

  The web app calls us on the visitor's behalf, so it says so with
  `x-inkwell-crawler: 1` (`crawlerHeaders()` in lib/crawler.ts); clients that
  call the API themselves are judged by their own user agent. Forging the header
  only gets someone slightly older numbers. A signed-in member never counts.
  Crawlers that pose as browsers aren't caught.
  """

  import Plug.Conn, only: [get_req_header: 2]

  def visit?(%{assigns: %{current_user: %{}}}), do: false

  def visit?(conn) do
    get_req_header(conn, "x-inkwell-crawler") == ["1"] or
      case get_req_header(conn, "user-agent") do
        [ua | _] when ua != "" -> Inkwell.Reads.bot?(ua)
        # Our own web server may send none; that isn't evidence of a crawler.
        _ -> false
      end
  end
end
