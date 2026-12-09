import { NextRequest, NextResponse } from "next/server";
import { getToken } from "@/lib/session";
import { SERVER_API } from "@/lib/api";
import { proxyJson, upstreamFetch } from "@/lib/proxy";

/** Plus bought in the iPhone app: the server checks Apple's signed transaction (lib/app-purchase.ts). */
export async function POST(req: NextRequest) {
  const token = await getToken();
  if (!token) return NextResponse.json({ error: "Authentication required" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const res = await upstreamFetch(`${SERVER_API}/api/billing/app-store`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ signed_transaction: body?.signed_transaction }),
    cache: "no-store",
  });
  return proxyJson(res);
}
