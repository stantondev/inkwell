import { NextRequest, NextResponse } from "next/server";
import { getToken } from "@/lib/session";
import { SERVER_API } from "@/lib/api";
import { proxyJson, upstreamFetch } from "@/lib/proxy";

export async function GET(request: NextRequest) {
  const token = await getToken();

  const { searchParams } = new URL(request.url);
  const page = searchParams.get("page") || "1";
  const category = searchParams.get("category");
  const tag = searchParams.get("tag");
  const sort = searchParams.get("sort");
  const source = searchParams.get("source");
  const perPage = searchParams.get("per_page");
  const prompt = searchParams.get("prompt");

  const params = new URLSearchParams({ page });
  if (category) params.set("category", category);
  if (tag) params.set("tag", tag);
  if (sort) params.set("sort", sort);
  if (source) params.set("source", source);
  if (perPage) params.set("per_page", perPage);
  if (prompt) params.set("prompt", prompt);

  try {
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await upstreamFetch(`${SERVER_API}/api/explore?${params}`, {
      headers,
      cache: "no-store",
    });
    return proxyJson(res);
  } catch (err) {
    console.error("Proxy /api/explore error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
