/** Crawlers, link-preview fetchers and scripts, by the name they give themselves. */
const BOT_UA =
  /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|mastodon|pleroma|akkoma|misskey|gotosocial|curl|wget|python|go-http|headless/i;

export function isCrawlerUserAgent(userAgent: string | null | undefined): boolean {
  return BOT_UA.test(userAgent ?? "");
}
