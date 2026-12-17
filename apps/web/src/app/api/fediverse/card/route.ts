import { NextRequest } from "next/server";
import { getToken } from "@/lib/session";
import { SERVER_API } from "@/lib/api";
import { proxyJson, upstreamFetch } from "@/lib/proxy";

// GET /api/fediverse/card?handle=user@server — the calling card of a fediverse account.
export async function GET(request: NextRequest) {
  const handle = request.nextUrl.searchParams.get("handle") ?? "";
  const token = await getToken();
  const res = await upstreamFetch(`${SERVER_API}/api/fediverse/card?handle=${encodeURIComponent(handle)}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    cache: "no-store",
    signal: AbortSignal.timeout(8_000),
  });
  return proxyJson(res);
}
