/**
 * The home page's letter, at an address signed-in members can open.
 *
 * "/" sends members straight to their Feed, so without this they would never
 * see the letter again after joining. A signed-out visitor has no use for a
 * second copy: they are sent to the home page, which is the same letter.
 */
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getSite } from "@/lib/site";
import { getToken } from "@/lib/session";
import { LetterLanding } from "@/components/landing/letter/letter-landing";

// Rendered per request: the letter reads the API, and builds have no API_URL
// (see CLAUDE.md, robots/sitemap).
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "A letter for you",
  description: "The letter Inkwell hands to everyone who arrives: what it is, who's writing here, and how it's paid for.",
  // The home page is the copy search engines should know.
  robots: { index: false, follow: true },
};

export default async function LetterPage() {
  // The letter is inkwell.social's own; a self-hosted server keeps its plain home page.
  if (getSite().selfHosted) notFound();
  if (!(await getToken())) redirect("/");
  return <LetterLanding />;
}
