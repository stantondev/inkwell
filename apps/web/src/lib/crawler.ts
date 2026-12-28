import { headers } from "next/headers";
import { isCrawlerUserAgent } from "./crawler-ua";

/**
 * Headers for server-side API calls that tell the API this page is being
 * loaded by a crawler, so it doesn't start background work (reply fetching,
 * link previews, count refreshes) for it. Pass it to `apiFetch` on pages that
 * show fediverse posts or footnotes. See InkwellWeb.Helpers.Crawler.
 */
export async function crawlerHeaders(): Promise<Record<string, string>> {
  return isCrawlerUserAgent((await headers()).get("user-agent")) ? { "X-Inkwell-Crawler": "1" } : {};
}
