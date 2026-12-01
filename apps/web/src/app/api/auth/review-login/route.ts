/**
 * POST /api/auth/review-login  { email, code }
 *
 * App store reviewers sign in to one account with a code instead of an
 * emailed link (Inkwell.Auth.ReviewLogin on the API). Sets the session cookie
 * like /api/auth/verify.
 */
import { NextRequest, NextResponse } from "next/server";
import { SERVER_API } from "@/lib/api";
import { TOKEN_COOKIE } from "@/lib/session";
import { RETURN_TO_COOKIE, readReturnTo, signedInDestination } from "@/lib/return-to";

const TOKEN_MAX_AGE = 60 * 60 * 24 * 90; // 90 days

export async function POST(request: NextRequest) {
  let body: { email?: unknown; code?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  let res: Response;
  try {
    res = await fetch(`${SERVER_API}/api/auth/review-login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // Same rate-limit identity as the magic-link proxy.
        "X-Forwarded-For":
          request.headers.get("x-forwarded-for") ?? request.headers.get("x-real-ip") ?? "unknown",
        "X-Inkwell-Client-IP":
          request.headers.get("fly-client-ip") ?? request.headers.get("x-real-ip") ?? "",
      },
      body: JSON.stringify({ email: body.email, code: body.code }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    return NextResponse.json({ error: "Inkwell is briefly unavailable. Please try again." }, { status: 503 });
  }

  let data: { ok?: boolean; token?: string; error?: string; user?: { settings?: { onboarded?: boolean } } };
  try {
    data = await res.json();
  } catch {
    return NextResponse.json({ error: "Inkwell is briefly unavailable. Please try again." }, { status: 503 });
  }

  if (!res.ok || !data.ok || !data.token) {
    const status = res.status === 429 ? 429 : res.status >= 500 ? 503 : 401;
    return NextResponse.json(
      { error: status === 429 ? "Too many tries. Wait a few minutes and try again." : data.error ?? "That code isn't right." },
      { status }
    );
  }

  const returnTo = readReturnTo(request.cookies.get(RETURN_TO_COOKIE)?.value);
  const response = NextResponse.json({ ok: true, destination: signedInDestination(data.user?.settings?.onboarded, returnTo) });
  if (returnTo) response.cookies.set(RETURN_TO_COOKIE, "", { maxAge: 0, path: "/" });
  response.cookies.set(TOKEN_COOKIE, data.token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: TOKEN_MAX_AGE,
    path: "/",
  });
  return response;
}
