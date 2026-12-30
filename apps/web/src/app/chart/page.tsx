import type { Metadata } from "next";
import { getToken } from "@/lib/session";
import { requireSession } from "@/lib/require-session";
import { apiFetch } from "@/lib/api";
import { getSite } from "@/lib/site";
import { FetchError } from "@/components/fetch-error";
import { ChartRoom, type ChartData } from "./chart-room";
import { ChartWelcome } from "./chart-welcome";

export const dynamic = "force-dynamic";

/**
 * Signed in, this is the member's own private chart. Signed out, it is the welcome page that says what a
 * birth chart here is and how to make one: shared films send people to this address.
 */
export async function generateMetadata(): Promise<Metadata> {
  if (await getToken()) return { title: "Birth chart", robots: { index: false, follow: false } };
  const site = getSite();
  const title = "What does your sky say? A free birth chart";
  const description =
    "The sky as it stood when you were born, drawn so you can turn it and read in plain words, with a name of its own and a short film. Free on " + site.name + ".";
  return {
    title,
    description,
    alternates: { canonical: "/chart" },
    // Not in search engines until the feature is announced; link previews don't need it.
    robots: { index: false, follow: true },
    openGraph: {
      type: "website",
      siteName: site.name,
      title,
      description,
      url: "/chart",
      images: [{ url: "/api/og/chart", width: 1200, height: 630, alt: "What does your sky say? Make your birth chart." }],
    },
    twitter: { card: "summary_large_image", title, description, images: ["/api/og/chart"] },
  };
}

export default async function ChartPage() {
  if (!(await getToken())) {
    return (
      <div className="min-h-screen" style={{ background: "var(--background)", color: "var(--foreground)" }}>
        <div className="mx-auto max-w-6xl px-4 py-8">
          <ChartWelcome />
        </div>
      </div>
    );
  }
  const session = await requireSession("/chart");

  let data: ChartData | null = null;
  let failed = false;
  try {
    data = (await apiFetch<{ data: ChartData | null }>("/api/me/birth-chart", {}, session.token)).data;
  } catch {
    failed = true;
  }

  return (
    <div className="min-h-screen" style={{ background: "var(--background)", color: "var(--foreground)" }}>
      <div className="mx-auto max-w-6xl px-4 py-8">
        {failed ? (
          <FetchError message="We couldn't open your chart." />
        ) : (
          <ChartRoom initial={data} username={session.user.username} />
        )}
      </div>
    </div>
  );
}
