import { NextRequest, NextResponse } from "next/server";
import { NAV_COOKIE } from "@/lib/nav-style";

/**
 * Preview switch for the index tabs navigation (lib/nav-style.ts).
 * /dev/nav?style=tabs turns it on for this browser, ?style=contents turns it
 * off; either way you land on the Feed. Not linked from anywhere.
 */
export async function GET(request: NextRequest) {
  const style = request.nextUrl.searchParams.get("style");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? request.nextUrl.host;
  const proto = request.headers.get("x-forwarded-proto") ?? request.nextUrl.protocol.replace(":", "");
  const res = NextResponse.redirect(`${proto}://${host}/feed`);
  if (style === "tabs") {
    res.cookies.set(NAV_COOKIE, "tabs", { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  } else {
    res.cookies.delete(NAV_COOKIE);
  }
  res.headers.set("X-Robots-Tag", "noindex");
  return res;
}
