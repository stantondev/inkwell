import { LEGACY_THEME_MAP, PROFILE_FONTS, PROFILE_THEMES } from "./profile-themes";

// The calling card that opens when the pointer rests on a writer's name
// (components/calling-cards.tsx; API: Inkwell.CallingCard).

export interface CallingCard {
  username: string;
  display_name: string | null;
  pronouns: string | null;
  status: string | null;
  bio: string | null;
  joined_at: string;
  avatar_url: string | null;
  avatar_frame: string | null;
  avatar_animation: string | null;
  subscription_tier: string;
  profile_theme: string | null;
  profile_font: string | null;
  profile_background_color: string | null;
  profile_accent_color: string | null;
  profile_foreground_color: string | null;
  latest_entry: { title: string; slug: string; published_at: string } | null;
  relationship: "self" | "pen_pals" | "following" | "incoming" | null;
  letter_access: "letter" | "request" | null;
  /** Pen pals you share. Named only when they're in the writer's public Top Pen Pals. */
  in_common: { count: number; names: string[] } | null;
}

/** Someone on Mastodon or another fediverse server (Inkwell.CallingCard.for_fediverse). */
export interface FediverseCard {
  remote_actor_id: string;
  username: string;
  domain: string;
  display_name: string;
  bio: string | null;
  avatar_url: string | null;
  profile_url: string | null;
  joined_at: string | null;
  bot: boolean;
  /** The newest of their posts Inkwell has, not necessarily their newest. */
  latest_entry: { id: string; title: string; published_at: string } | null;
  relationship: "following" | "requested" | null;
  follows_you: boolean;
  letter_access: "letter" | null;
}

/**
 * Who a link's calling card is for: "username" for a member, "user@server"
 * for a fediverse account, or null when it shouldn't have one.
 *
 * A member's name must link to their page on this site: a post from another
 * Inkwell server can carry `data-mention="alice"` too. An @mention written on
 * Mastodon only has its link (https://server/@user), so it's read from that.
 */
export function cardHandle(link: {
  name: string | null | undefined;
  mention: boolean;
  origin: string;
  pathname: string;
  siteOrigin: string;
}): string | null {
  const { name, mention, origin, pathname } = link;
  const here = origin === link.siteOrigin;

  const full = name?.match(/^@?([a-z0-9_.-]{1,100})@([a-z0-9.-]+\.[a-z]{2,})$/i);
  if (full) {
    return full[2].toLowerCase() === new URL(link.siteOrigin).hostname
      ? full[1]
      : `${full[1]}@${full[2].toLowerCase()}`;
  }
  if (name) {
    if (!/^[a-z0-9_]{1,30}$/i.test(name) || !here) return null;
    return pathname.toLowerCase() === `/${name.toLowerCase()}` ? name : null;
  }

  if (!mention) return null;
  if (here) return pathname.match(/^\/([a-z0-9_]{1,30})$/i)?.[1] ?? null;
  if (!origin.startsWith("https://")) return null;
  const user = pathname.match(/^\/(?:@|users?\/|u\/)([a-z0-9_.-]{1,100})(?:@([a-z0-9.-]+\.[a-z]{2,}))?\/?$/i);
  return user ? `${user[1]}@${(user[2] ?? new URL(origin).hostname).toLowerCase()}` : null;
}

// ── The card's colours ───────────────────────────────────────────────────

type Rgb = [number, number, number];

function rgb(color: string | null | undefined): Rgb | null {
  const hex = color?.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)?.[1];
  if (!hex) return null;
  const full = hex.length === 3 ? [...hex].map((c) => c + c).join("") : hex;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as Rgb;
}

function luminance(c: Rgb): number {
  const [r, g, b] = c.map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast of two hex colours; 0 when either isn't one. */
export function contrast(a: string | null | undefined, b: string | null | undefined): number {
  const [x, y] = [rgb(a), rgb(b)];
  if (!x || !y) return 0;
  const [hi, lo] = [luminance(x), luminance(y)].sort((m, n) => n - m);
  return (hi + 0.05) / (lo + 0.05);
}

const READABLE = 4.5;

export interface CardLook {
  /** CSS custom properties for the card; empty = Inkwell's own paper. */
  vars: Record<string, string>;
  corners: "rounded" | "sharp" | "pill";
}

/**
 * The card wears the writer's page theme. On their page those colours sit on
 * backgrounds and pictures the card doesn't have, so anything that wouldn't
 * be readable here falls back: their text colour to the theme's, then to
 * black or white; their accent to the text colour.
 */
export function cardLook(card: CallingCard): CardLook {
  const isPlus = card.subscription_tier === "plus";
  const id = card.profile_theme ?? "default";
  const theme = PROFILE_THEMES.find((t) => t.id === (LEGACY_THEME_MAP[id] ?? id));
  const own = (color: string | null) => (isPlus && rgb(color) ? color : null);

  const vars: Record<string, string> = {};
  const font = PROFILE_FONTS.find((f) => f.id === ((isPlus && card.profile_font) || theme?.defaultFont));
  if (font && font.id !== "default") vars["--card-serif"] = font.family;
  else if (theme?.defaultFont === "default") vars["--card-serif"] = "var(--font-inter), system-ui, sans-serif";

  const paper = own(card.profile_background_color) ?? theme?.vars["--profile-bg"];
  // Inkwell Classic with no background of their own: our paper, which follows
  // the reader's light or dark mode, so no fixed colours can go on it.
  if (paper) {
    const ink =
      [own(card.profile_foreground_color), theme?.vars["--profile-foreground"], "#1c1917"].find(
        (c) => contrast(c, paper) >= READABLE,
      ) ?? "#ffffff";
    const accent =
      [own(card.profile_accent_color), theme?.vars["--profile-accent"]].find((c) => contrast(c, paper) >= READABLE) ?? ink;
    vars["--background"] = paper;
    vars["--surface"] = paper;
    vars["--card-paper"] = paper;
    vars["--foreground"] = ink;
    vars["--accent"] = accent;
    vars["--muted"] = `color-mix(in srgb, ${ink} 74%, ${paper})`;
    vars["--border"] = `color-mix(in srgb, ${ink} 20%, ${paper})`;
  }

  return { vars, corners: theme?.borderStyle ?? "rounded" };
}

// ── The card's words ─────────────────────────────────────────────────────

const dayOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** "today", "yesterday", "4 days ago", "Mar 3", "Mar 3, 2025" in the reader's own time zone. */
export function whenWritten(iso: string, now = new Date()): string {
  const at = new Date(iso);
  const days = Math.round((dayOf(now) - dayOf(at)) / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 7) return `${days} days ago`;
  return at.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(at.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
  });
}

/** "Writing here since March", with the year once it isn't this one. */
export function sinceLine(card: Pick<CallingCard, "joined_at" | "latest_entry">, now = new Date()): string {
  const at = new Date(card.joined_at);
  const when = at.toLocaleDateString("en-US", {
    month: "long",
    ...(at.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
  });
  return `${card.latest_entry ? "Writing here" : "On Inkwell"} since ${when}`;
}

/** "On mastodon.social since November 2022" */
export function abroadSinceLine(card: Pick<FediverseCard, "domain" | "joined_at">): string {
  if (!card.joined_at) return `On ${card.domain}`;
  // Servers give the day without a time, so it's read in UTC.
  const when = new Date(card.joined_at).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  return `On ${card.domain} since ${when}`;
}

export function inCommonLine(common: CallingCard["in_common"]): string | null {
  if (!common || common.count < 1) return null;
  const { count, names } = common;
  if (names.length === 0) return count === 1 ? "You have a pen pal in common" : `You have ${count} pen pals in common`;
  const others = count - names.length;
  if (others > 0) return `Pen pals with ${names.join(", ")} and ${others} ${others === 1 ? "other" : "others"} you know`;
  return `Pen pals with ${names.join(" and ")}, who you know`;
}
