/**
 * GET /.well-known/apple-app-site-association
 *
 * Tells iPhones that the Inkwell app (apps/mobile, bundle social.inkwell.app)
 * may open inkwell.social links itself (Universal Links), so a sign-in link
 * tapped in an email opens the app where it was asked for, not Safari.
 * The app claims the domain with its `applinks:inkwell.social` entitlement;
 * Apple fetches this file (through its CDN, cached for a while) to confirm.
 *
 * The app id is "<Apple Team ID>.social.inkwell.app". The Team ID is on the
 * Apple Developer account's Membership page; APPLE_TEAM_ID on inkwell-web
 * overrides the one below. With no Team ID the file lists no app.
 *
 * Only on inkwell.social: a self-hosted server's links aren't this app's.
 */
import { NextResponse } from "next/server";
import { getSite } from "@/lib/site";

// Filled in after enrollment in the Apple Developer Program.
const TEAM_ID = "R6BA4R3BD6";

export const dynamic = "force-dynamic";

export async function GET() {
  const teamId = (process.env.APPLE_TEAM_ID || TEAM_ID).trim();
  const appIDs = !getSite().selfHosted && /^[A-Z0-9]{10}$/.test(teamId) ? [`${teamId}.social.inkwell.app`] : [];

  const body = {
    applinks: {
      details: appIDs.length
        ? [
            {
              appIDs,
              components: [
                // Files and the API are never pages to open in the app.
                { "/": "/api/*", exclude: true },
                { "/": "/_next/*", exclude: true },
                { "/": "/.well-known/*", exclude: true },
                { "/": "*" },
              ],
            },
          ]
        : [],
    },
  };

  return NextResponse.json(body, { headers: { "Cache-Control": "public, max-age=3600" } });
}
