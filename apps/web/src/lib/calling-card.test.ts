import assert from "node:assert/strict";
import { test } from "node:test";
import { cardLook, cardUsername, contrast, inCommonLine, sinceLine, whenWritten, type CallingCard } from "./calling-card";
import { PROFILE_THEMES } from "./profile-themes";

const CARD: CallingCard = {
  username: "wren", display_name: "Wren", pronouns: null, status: null, bio: null,
  joined_at: "2026-03-11T12:00:00Z", avatar_url: null, avatar_frame: null, avatar_animation: null,
  subscription_tier: "free", profile_theme: "default", profile_font: null, profile_background_color: null,
  profile_accent_color: null, profile_foreground_color: null, latest_entry: null, relationship: null,
  letter_access: null, in_common: null,
};

test("only links to a member's own page on this site get a card", () => {
  const link = (name: string | null, href: string) => {
    const u = new URL(href);
    return cardUsername({ name, origin: u.origin, pathname: u.pathname, siteOrigin: "https://inkwell.social" });
  };
  assert.equal(link("tim", "https://inkwell.social/tim"), "tim");
  assert.equal(link("Tim", "https://inkwell.social/tim"), "Tim");
  assert.equal(link("tim", "https://other.example/tim"), null);
  assert.equal(link("tim", "https://inkwell.social/tim/an-entry"), null);
  assert.equal(link("tim@appdot.net", "https://appdot.net/@tim"), null);
  assert.equal(link(null, "https://inkwell.social/tim"), null);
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
