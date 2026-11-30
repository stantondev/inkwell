"use client";

import { useState } from "react";
import Link from "next/link";

export function StopWeekly({ token }: { token: string }) {
  const [state, setState] = useState<"ask" | "working" | "done" | "error">(token ? "ask" : "error");

  const stop = async () => {
    setState("working");
    try {
      const res = await fetch(
        `/api/email-notifications/unsubscribe?list=weekly&token=${encodeURIComponent(token)}`,
        { method: "POST" }
      );
      setState(res.ok ? "done" : "error");
    } catch {
      setState("error");
    }
  };

  const heading = { fontFamily: "var(--font-lora, Georgia, serif)" };

  if (state === "done") {
    return (
      <>
        <h1 className="text-xl font-semibold mb-2" style={heading}>
          The weekly email is off
        </h1>
        <p className="text-sm mb-5" style={{ color: "var(--muted)" }}>
          You won&apos;t get it anymore. Other emails (footnotes, mentions, letters) are unchanged.
          You can turn it back on in Settings → Notifications.
        </p>
        <Link
          href="/settings/notifications"
          className="inline-block rounded-full border px-5 py-2 text-sm font-medium"
          style={{ borderColor: "var(--border)", color: "var(--foreground)" }}
        >
          Email settings
        </Link>
      </>
    );
  }

  if (state === "error") {
    return (
      <>
        <h1 className="text-xl font-semibold mb-2" style={heading}>
          That link didn&apos;t work
        </h1>
        <p className="text-sm mb-5" style={{ color: "var(--muted)" }}>
          It may be incomplete. You can turn the weekly email off in Settings → Notifications.
        </p>
        <Link
          href="/settings/notifications"
          className="inline-block rounded-full border px-5 py-2 text-sm font-medium"
          style={{ borderColor: "var(--border)", color: "var(--foreground)" }}
        >
          Email settings
        </Link>
      </>
    );
  }

  return (
    <>
      <h1 className="text-xl font-semibold mb-2" style={heading}>
        Stop the weekly email?
      </h1>
      <p className="text-sm mb-6" style={{ color: "var(--muted)" }}>
        It&apos;s the Sunday email of what the people you follow wrote that week. Other emails
        (footnotes, mentions, letters) won&apos;t change.
      </p>
      <button
        type="button"
        onClick={stop}
        disabled={state === "working"}
        className="rounded-full px-6 py-2.5 text-sm font-medium"
        style={{ background: "var(--accent)", color: "var(--background)", opacity: state === "working" ? 0.6 : 1 }}
      >
        {state === "working" ? "Turning it off…" : "Stop the weekly email"}
      </button>
    </>
  );
}
