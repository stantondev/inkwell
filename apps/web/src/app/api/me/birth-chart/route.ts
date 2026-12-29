import { NextRequest, NextResponse } from "next/server";
import { getToken } from "@/lib/session";
import { SERVER_API } from "@/lib/api";
import { proxyJson, upstreamFetch } from "@/lib/proxy";

/**
 * The signed-in member's birth chart. The chart is worked out in the browser;
 * only planet positions pass through here, never a birth date, time or place.
 */
async function forward(method: "GET" | "PUT" | "DELETE", body?: string) {
  const token = await getToken();
  if (!token) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  const res = await upstreamFetch(`${SERVER_API}/api/me/birth-chart`, {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
    body,
    cache: "no-store",
  });
  return proxyJson(res);
}

export const GET = () => forward("GET");
export const PUT = async (request: NextRequest) => forward("PUT", await request.text());
export const DELETE = () => forward("DELETE");
