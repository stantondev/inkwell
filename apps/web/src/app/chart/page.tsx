import type { Metadata } from "next";
import { requireSession } from "@/lib/require-session";
import { apiFetch } from "@/lib/api";
import { FetchError } from "@/components/fetch-error";
import { ChartRoom, type ChartData } from "./chart-room";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Birth chart", robots: { index: false, follow: false } };

export default async function ChartPage() {
  const session = await requireSession("/chart");

  let data: ChartData | null = null;
  let failed = false;
  try {
    data = (await apiFetch<{ data: ChartData | null }>("/api/me/birth-chart", {}, session.token)).data;
  } catch {
    failed = true;
  }

  return (
    <div className="min-h-screen" style={{ background: "var(--background)", color: "var(--foreground)" }}>
      <div className="mx-auto max-w-6xl px-4 py-8">
        {failed ? (
          <FetchError message="We couldn't open your chart." />
        ) : (
          <ChartRoom initial={data} username={session.user.username} />
        )}
      </div>
    </div>
  );
}
