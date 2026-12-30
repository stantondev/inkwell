import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import { LOGO_RATIO, logoDataUri } from "../og/og-shared";
import { SPLASH_SIZES } from "@/lib/splash-screens";

/**
 * Launch screen for the installed app on iPhone/iPad (apple-touch-startup-
 * image). iOS wants one image per screen size, so they're drawn on request
 * instead of shipping dozens of PNGs. Only the sizes in SPLASH_SIZES are
 * drawn; they never change, so they're cached for a year.
 */
export async function GET(req: NextRequest) {
  const w = Number(req.nextUrl.searchParams.get("w"));
  const h = Number(req.nextUrl.searchParams.get("h"));
  const dark = req.nextUrl.searchParams.get("dark") === "1";
  const known = SPLASH_SIZES.some((s) => s.w * s.dpr === w && s.h * s.dpr === h);
  if (!known) return new Response("Unknown size", { status: 404 });

  const bg = dark ? "#0c0a09" : "#fafaf9";
  const logo = await logoDataUri(dark ? "#ffffff" : undefined);
  const logoWidth = Math.round(Math.min(w, h) * 0.62);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: bg,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logo} width={logoWidth} height={Math.round(logoWidth / LOGO_RATIO)} alt="" />
      </div>
    ),
    {
      width: w,
      height: h,
      headers: { "Cache-Control": "public, max-age=31536000, immutable" },
    }
  );
}
