import type { Metadata } from "next";
import { StopWeekly } from "./stop-weekly";

export const metadata: Metadata = {
  title: "Weekly email",
  robots: { index: false, follow: false },
};

/**
 * The "Stop these weekly emails" link in the weekly reading email. Asks
 * before turning it off, so a mail scanner that opens every link can't
 * unsubscribe anyone (mail clients' own one-click unsubscribe POSTs straight
 * to the API instead).
 */
export default async function StopWeeklyPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const token = typeof query.token === "string" ? query.token : "";

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-md">
        <div
          className="rounded-2xl border p-8 text-center"
          style={{ borderColor: "var(--border)", background: "var(--surface)" }}
        >
          <StopWeekly token={token} />
        </div>
      </div>
    </div>
  );
}
