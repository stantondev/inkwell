import { NextRequest, NextResponse } from "next/server";
import { getToken } from "@/lib/session";
import { SERVER_API } from "@/lib/api";
import { proxyJson, upstreamFetch } from "@/lib/proxy";

/** Plus bought in the Android app: the server checks the purchase with Google (lib/app-purchase.ts). */
export async function POST(req: NextRequest) {
  const token = await getToken();
  if (!token) return NextResponse.json({ error: "Authentication required" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const res = await upstreamFetch(`${SERVER_API}/api/billing/google-play`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ purchase_token: body?.purchase_token }),
    cache: "no-store",
  });
  return proxyJson(res);
}
