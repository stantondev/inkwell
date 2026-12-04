/**
 * GET /.well-known/security.txt — RFC 9116
 *
 * Tells security researchers where to report a problem. Uses this server's
 * contact address, so a self-hosted server lists its own operator.
 * Expires is required and must be under a year away; it's computed per
 * request so it never lapses.
 */
import { getSite, siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

const VALID_DAYS = 180;

export async function GET() {
  const site = getSite();
  const expires = new Date(Date.now() + VALID_DAYS * 24 * 60 * 60 * 1000);
  expires.setUTCHours(0, 0, 0, 0);

  const lines = [
    `Contact: mailto:${site.contactEmail}`,
    `Expires: ${expires.toISOString().replace(".000Z", "Z")}`,
    "Preferred-Languages: en",
    `Canonical: ${siteUrl("/.well-known/security.txt")}`,
  ];

  return new Response(lines.join("\n") + "\n", {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
