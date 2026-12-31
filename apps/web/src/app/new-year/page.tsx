import type { Metadata, Viewport } from "next";
import { getSession } from "@/lib/session";
import { apiFetch } from "@/lib/api";
import { getSite } from "@/lib/site";
import { yearFor } from "@/lib/new-year";
import { Ceremony, type KeptPage } from "./ceremony";

// The year turns over on December 26, so this is never prerendered.
export const dynamic = "force-dynamic";

// The browser's own strip round the clock goes dark with the sky.
export const viewport: Viewport = { themeColor: "#070c22" };

export async function generateMetadata(): Promise<Metadata> {
  const site = getSite();
  const year = yearFor(new Date());
  const title = `Put ${year} on paper`;
  const description = `Ten quiet minutes to look back at ${year - 1}, let go of what you\u2019re done carrying, and write down what you want from ${year}. Free on ${site.name}, and private unless you share it.`;
  const image = { url: "/api/og/new-year", width: 1200, height: 630, alt: title };
  return {
    title,
    description,
    alternates: { canonical: "/new-year" },
    openGraph: { type: "website", siteName: site.name, title, description, url: "/new-year", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

/** The New Year page. Anyone can go through it; keeping the page takes an account. */
export default async function NewYearPage() {
  const session = await getSession();
  let pages: KeptPage[] = [];
  if (session) {
    try {
      pages = (await apiFetch<{ data: KeptPage[] }>("/api/me/year-pages", {}, session.token)).data ?? [];
    } catch {
      // Only used to say "you've written this already"; the page works without it.
    }
  }
  return (
    <Ceremony
      year={yearFor(new Date())}
      me={session ? { username: session.user.username, name: session.user.display_name || session.user.username } : null}
      pages={pages}
      asked={typeof session?.user.settings?.year_page_note === "boolean" ? session.user.settings.year_page_note : null}
    />
  );
}
