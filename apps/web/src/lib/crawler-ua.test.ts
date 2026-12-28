// Who counts as a crawler (npm run test:crawler -w apps/web).
import assert from "node:assert/strict";
import { test } from "node:test";
import { isCrawlerUserAgent } from "./crawler-ua";

test("crawlers and fetchers that name themselves", () => {
  for (const ua of [
    "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
    "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2)",
    "Mozilla/5.0 (compatible; Bytespider)",
    "facebookexternalhit/1.1",
    "Mastodon/4.7.2 (http.rb/5.2.0; +https://mastodon.social/)",
    "python-requests/2.32",
  ])
    assert.equal(isCrawlerUserAgent(ua), true, ua);
});

test("readers, in browsers and in the apps, are not", () => {
  for (const ua of [
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36",
    "Mozilla/5.0 (iPhone; CPU iPhone OS 27_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1",
    "Mozilla/5.0 (Linux; Android 16; SM-G988U) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/143.0.0.0 Mobile Safari/537.36 InkwellApp/0.1.2 (android)",
    "",
    null,
  ])
    assert.equal(isCrawlerUserAgent(ua), false, String(ua));
});
