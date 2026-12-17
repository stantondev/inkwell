import assert from "node:assert/strict";
import { test } from "node:test";
import { abroadSinceLine, cardHandle, cardLook, contrast, inCommonLine, sinceLine, whenWritten, type CallingCard } from "./calling-card";
import { PROFILE_THEMES } from "./profile-themes";

const CARD: CallingCard = {
  username: "wren", display_name: "Wren", pronouns: null, status: null, bio: null,
  joined_at: "2026-03-11T12:00:00Z", avatar_url: null, avatar_frame: null, avatar_animation: null,
  subscription_tier: "free", profile_theme: "default", profile_font: null, profile_background_color: null,
  profile_accent_color: null, profile_foreground_color: null, latest_entry: null, relationship: null,
  letter_access: null, in_common: null,
};

const handle = (name: string | null, href: string, mention = false) => {
  const u = new URL(href);
  return cardHandle({ name, mention, origin: u.origin, pathname: u.pathname, siteOrigin: "https://inkwell.social" });
};

test("a member's card needs a link to their own page on this site", () => {
  assert.equal(handle("tim", "https://inkwell.social/tim"), "tim");
  assert.equal(handle("Tim", "https://inkwell.social/tim"), "Tim");
  assert.equal(handle("tim", "https://other.example/tim"), null);
  assert.equal(handle("tim", "https://inkwell.social/tim/an-entry"), null);
  assert.equal(handle(null, "https://inkwell.social/tim"), null);
});

test("fediverse people go by their handle", () => {
  assert.equal(handle("tim@Appdot.net", "https://appdot.net/@tim"), "tim@appdot.net");
  assert.equal(handle("@tim@appdot.net", "https://appdot.net/@tim"), "tim@appdot.net");
  assert.equal(handle("tim@inkwell.social", "https://inkwell.social/tim"), "tim");
  assert.equal(handle("tim@nowhere", "https://appdot.net/@tim"), null);
});

test("mentions written on other servers are read from their link", () => {
  assert.equal(handle(null, "https://mastodon.social/@Gargron", true), "Gargron@mastodon.social");
  assert.equal(handle(null, "https://mastodon.social/@ada@social.example", true), "ada@social.example");
  assert.equal(handle(null, "https://social.example/users/ada", true), "ada@social.example");
  assert.equal(handle(null, "https://activitypub.space/user/julian", true), "julian@activitypub.space");
  assert.equal(handle(null, "https://inkwell.social/tim", true), "tim");
  assert.equal(handle(null, "https://mastodon.social/tags/cats", true), null);
  assert.equal(handle(null, "https://mastodon.social/@Gargron/1234", true), null);
  assert.equal(handle(null, "http://mastodon.social/@Gargron", true), null);
  assert.equal(handle(null, "https://mastodon.social/@Gargron"), null);
});

test("how long they've been on their server", () => {
  assert.equal(abroadSinceLine({ domain: "mastodon.social", joined_at: "2022-11-01T00:00:00Z" }), "On mastodon.social since November 2022");
  assert.equal(abroadSinceLine({ domain: "mastodon.social", joined_at: null }), "On mastodon.social");
});

test("every theme is readable on its card", () => {
  for (const theme of PROFILE_THEMES) {
    const { vars } = cardLook({ ...CARD, profile_theme: theme.id });
    if (theme.id === "default") {
      assert.equal(vars["--card-paper"], undefined);
      continue;
    }
    assert.ok(contrast(vars["--foreground"], vars["--card-paper"]) >= 4.5, theme.id);
    assert.ok(contrast(vars["--accent"], vars["--card-paper"]) >= 4.5, theme.id);
  }
});

test("a writer's own colours are used when readable, and only with Plus", () => {
  const mine = { ...CARD, profile_background_color: "#102030", profile_foreground_color: "#ffffff", profile_accent_color: "#ffcc00" };
  assert.deepEqual(cardLook(mine).vars["--card-paper"], undefined);
  const plus = cardLook({ ...mine, subscription_tier: "plus" }).vars;
  assert.equal(plus["--card-paper"], "#102030");
  assert.equal(plus["--foreground"], "#ffffff");
  assert.equal(plus["--accent"], "#ffcc00");
});

test("unreadable colours fall back", () => {
  const plus = { ...CARD, subscription_tier: "plus" };
  // White text chosen for a dark background picture the card doesn't have.
  assert.equal(cardLook({ ...plus, profile_foreground_color: "#ffffff" }).vars["--foreground"], undefined);
  const pale = cardLook({ ...plus, profile_background_color: "#ffffff", profile_foreground_color: "#eeeeee", profile_accent_color: "#ffff99" }).vars;
  assert.equal(pale["--foreground"], "#1c1917");
  assert.equal(pale["--accent"], "#1c1917");
  assert.equal(cardLook({ ...plus, profile_background_color: "#000" }).vars["--foreground"], "#ffffff");
  assert.equal(cardLook({ ...plus, profile_background_color: "url(x)" }).vars["--card-paper"], undefined);
});

test("dates and lines read naturally", () => {
  const now = new Date(2026, 11, 17, 9);
  const ago = (d: number) => new Date(2026, 11, 17 - d, 23).toISOString();
  assert.equal(whenWritten(new Date(2026, 11, 17, 1).toISOString(), now), "today");
  assert.equal(whenWritten(ago(1), now), "yesterday");
  assert.equal(whenWritten(ago(4), now), "4 days ago");
  assert.equal(whenWritten(new Date(2026, 2, 3, 12).toISOString(), now), "Mar 3");
  assert.equal(whenWritten(new Date(2005, 2, 3, 12).toISOString(), now), "Mar 3, 2005");
  const entry = { title: "x", slug: "x", published_at: ago(1) };
  assert.equal(sinceLine({ joined_at: CARD.joined_at, latest_entry: entry }, now), "Writing here since March");
  assert.equal(sinceLine({ joined_at: CARD.joined_at, latest_entry: null }, new Date(2027, 1, 1)), "On Inkwell since March 2026");
});

test("pen pals in common", () => {
  assert.equal(inCommonLine(null), null);
  assert.equal(inCommonLine({ count: 1, names: [] }), "You have a pen pal in common");
  assert.equal(inCommonLine({ count: 3, names: [] }), "You have 3 pen pals in common");
  assert.equal(inCommonLine({ count: 2, names: ["Laura", "Tim"] }), "Pen pals with Laura and Tim, who you know");
  assert.equal(inCommonLine({ count: 2, names: ["Laura"] }), "Pen pals with Laura and 1 other you know");
  assert.equal(inCommonLine({ count: 5, names: ["Laura", "Tim"] }), "Pen pals with Laura, Tim and 3 others you know");
});
