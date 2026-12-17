import { NextRequest } from "next/server";
import { getToken } from "@/lib/session";
import { SERVER_API } from "@/lib/api";
import { proxyJson, upstreamFetch } from "@/lib/proxy";

// GET /api/users/:username/card — the calling card that opens on a writer's name.
export async function GET(_request: NextRequest, { params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const token = await getToken();
  const res = await upstreamFetch(`${SERVER_API}/api/users/${encodeURIComponent(username)}/card`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    cache: "no-store",
    signal: AbortSignal.timeout(8_000),
  });
  return proxyJson(res);
}
