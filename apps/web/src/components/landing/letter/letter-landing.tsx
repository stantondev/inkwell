/**
 * The home page as a letter you open (inkwell.social's landing page).
 *
 * Server half: loads what the letter shows (recent entries, the stamps, the
 * plans and the live Founding seat count) and hands it to the client
 * component that draws and animates it. The copy is the old landing page's
 * own wherever a line already existed.
 *
 * Used by app/page.tsx (the home page) and app/letter (the same letter at an
 * address signed-in members can reach, since "/" sends them to their Feed).
 * Any page that renders it must be `force-dynamic`: it reads the API at
 * render time and builds have no API_URL.
 */
import { headers } from "next/headers";
import { apiFetch } from "@/lib/api";
import { appPlatformFromUserAgent } from "@/lib/native-app";
import { getSite } from "@/lib/site";
import { getSessionSafe } from "@/lib/session";
import { decodeEntities } from "@/lib/decode-entities";
import { PLUS_POINTS, PLUS_EXTRAS, billsLine, dollars, foundingPriceNote, type FoundingStatus } from "@/lib/plus-pitch";
import { STAMP_CONFIG } from "@/components/stamp-config";
import { stampImageUrl } from "@/components/stamp-art";
import { hand } from "@/app/stamp-album/fonts";
import { LetterHome, type LetterEntry, type LetterPricing, type LetterStamp } from "./letter-home";

interface ExploreEntry {
  id: string;
  title: string | null;
  excerpt: string | null;
  body_html: string;
  slug: string | null;
  author: { username: string; display_name: string; avatar_url: string | null };
}

interface TransparencySummary {
  founding: FoundingStatus | null;
  monthly_cost_cents?: number;
  monthly_revenue_cents?: number;
}

function excerptOf(entry: ExploreEntry): string {
  if (entry.excerpt) return decodeEntities(entry.excerpt);
  const text = decodeEntities(entry.body_html.replace(/<[^>]*>/g, "")).trim();
  return text.length <= 120 ? text : text.slice(0, 120).trimEnd() + "…";
}

/** Same pick as the home page: one titled entry per writer, showcase only. */
async function getRecentEntries(): Promise<LetterEntry[]> {
  try {
    const data = await apiFetch<{ data: ExploreEntry[] }>("/api/explore?per_page=40&source=inkwell&showcase=1");
    const seen = new Set<string>();
    return data.data
      .filter((e) => {
        if (!e.title || seen.has(e.author.username)) return false;
        seen.add(e.author.username);
        return true;
      })
      .slice(0, 6)
      .map((e) => ({
        id: e.id,
        title: decodeEntities(e.title ?? ""),
        excerpt: excerptOf(e),
        url: `/${e.author.username}/${e.slug ?? e.id}`,
        name: e.author.display_name || e.author.username,
        username: e.author.username,
      }));
  } catch {
    return [];
  }
}

/** What a year of membership costs (the Member card's "$50/year"). */
const YEARLY_MEMBER_CENTS = 5000;
const YEAR_WORDS = ["", "one", "two", "three", "four", "five", "six"];

/** "three" when the one-time price is about three years of membership; null when it isn't a round number. */
function yearsOfMembership(priceCents: number): string | null {
  const years = priceCents / YEARLY_MEMBER_CENTS;
  const whole = Math.round(years);
  return whole >= 2 && whole <= 6 && Math.abs(years - whole) <= 0.15 ? YEAR_WORDS[whole] : null;
}

async function getPricing(): Promise<LetterPricing | null> {
  if (getSite().selfHosted) return null;
  // Inside the Inkwell app Plus is sold through the app store only, so the
  // letter leaves its website prices and Founding offer out there.
  if (appPlatformFromUserAgent((await headers()).get("user-agent"))) return null;
  let t: TransparencySummary | null = null;
  try {
    t = (await apiFetch<{ data: TransparencySummary }>("/api/transparency")).data;
  } catch {
    t = null;
  }
  const soldOut = t?.founding?.remaining === 0;
  const founding = t?.founding && t.founding.remaining > 0 ? t.founding : null;
  return {
    billsSentence: billsLine(t?.monthly_cost_cents, t?.monthly_revenue_cents) ?? null,
    plusPoints: PLUS_POINTS.map((p) => ({ title: p.title, detail: p.detail })),
    plusExtras: PLUS_EXTRAS,
    founding: soldOut
      ? null
      : {
          price: dollars(founding?.price_cents ?? 14900),
          seats: founding ? `${founding.remaining} of ${founding.cap} left` : "Limited to 50",
          note: foundingPriceNote(founding) ?? null,
          // The seat chart needs the real count; without it the card shows none.
          sold: founding ? founding.sold : null,
          cap: founding?.cap ?? 50,
          years: yearsOfMembership(founding?.price_cents ?? 14900),
        },
  };
}

const STRIP = ["felt", "rooting", "beautifully_said", "holding_space", "thank_you", "made_me_laugh", "first_class"];

export async function LetterLanding() {
  const [entries, pricing, { session }] = await Promise.all([getRecentEntries(), getPricing(), getSessionSafe()]);

  const stamps: LetterStamp[] = STRIP.map((type) => ({
    type,
    url: stampImageUrl(type),
    label: STAMP_CONFIG[type]?.label ?? type,
    description: STAMP_CONFIG[type]?.description ?? "",
  }));

  // The postmark carries the day the letter is opened, and nothing about where.
  const now = new Date();
  const dateLong = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" }).format(now);
  const dayMonth = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(now).toUpperCase();

  return (
    <LetterHome
      entries={entries}
      stamps={stamps}
      pricing={pricing}
      dateLong={dateLong}
      postmark={[dayMonth, String(now.getFullYear())]}
      signedIn={!!session}
      handClass={hand.variable}
    />
  );
}
