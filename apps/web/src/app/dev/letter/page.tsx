/**
 * The home page's letter at an address signed-in members can open ("/" sends
 * them to their Feed). Not linked from anywhere and not indexed: the home
 * page is the one search engines should know.
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSite } from "@/lib/site";
import { LetterLanding } from "@/components/landing/letter/letter-landing";

// Rendered per request: at build time there is no API_URL, so a prerendered
// copy would bake in an empty letter (see CLAUDE.md, robots/sitemap).
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "A letter for you",
  robots: { index: false, follow: false },
};

export default function LetterPreviewPage() {
  // The letter is inkwell.social's own; a self-hosted server keeps its plain home page.
  if (getSite().selfHosted) notFound();
  return <LetterLanding />;
}
