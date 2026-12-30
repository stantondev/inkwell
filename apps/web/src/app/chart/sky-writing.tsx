"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { STICKY_SAVED_EVENT } from "@/components/jot-composer";
import { skyAbout } from "@/lib/astro/sky-prompts";
import { WriteAbout } from "./write-about";
import styles from "./chart.module.css";

interface Row {
  id: string;
  kind: string;
  title: string | null;
  opening: string;
  slug: string | null;
  status: string;
  privacy: string;
  prompt: string;
  published_at: string | null;
  updated_at: string;
}

const WHO: Record<string, string> = {
  public: "Anyone can read it",
  friends_only: "For your pen pals",
  private: "Only you",
  custom: "For a list of yours",
  circle: "For a circle",
  paid: "For subscribers",
};

/**
 * What the member has written from this page: their own entries and stickies, drafts included. The list is
 * theirs alone. No counts and no reminders here: it's a shelf, not a scoreboard.
 */
export function SkyWriting({ username }: { username: string }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/me/birth-chart/writing");
      const json = res.ok ? await res.json() : null;
      if (Array.isArray(json?.data)) { setRows(json.data); setFailed(false); } else setFailed(true);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    load();
    // A sticky jotted from this page shows up straight away.
    window.addEventListener(STICKY_SAVED_EVENT, load);
    return () => window.removeEventListener(STICKY_SAVED_EVENT, load);
  }, [load]);

  const day = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" });

  return (
    <section className={styles.writing} id="writing">
      <h3 className={styles.h3}>What you&rsquo;ve written about your sky</h3>
      <p className={styles.fine}>
        Entries and stickies you started from this page, drafts too. Only you see this list, and nothing about your
        chart is shared unless you write it and choose who reads it.
      </p>
      {rows === null && failed && (
        <p className={styles.fine}>
          This list didn&rsquo;t load. <button type="button" className={styles.linkButton} onClick={load}>Try again</button>
        </p>
      )}
      {rows !== null && rows.length === 0 && (
        <p className={styles.writingNone}>
          Nothing here yet. Every chapter, planet and turning point has a &ldquo;Write about this&rdquo;, and what you start
          there is kept here.
        </p>
      )}
      {rows !== null && rows.length > 0 && (
        <ul className={styles.writingList}>
          {rows.map((row) => {
            const draft = row.status === "draft";
            const href = draft || !row.slug ? `/editor?edit=${row.id}` : `/${username}/${row.slug}`;
            return (
              <li key={row.id}>
                <Link href={href}>
                  <span className={styles.writingTitle}>{row.title?.trim() || row.opening || "Untitled"}</span>
                  <span className={styles.writingMeta}>
                    {[
                      skyAbout(row.prompt),
                      row.kind === "sticky" ? "Sticky" : null,
                      draft ? "Draft, only you" : WHO[row.privacy] ?? null,
                      day.format(new Date(row.published_at ?? row.updated_at)),
                    ].filter(Boolean).join(" · ")}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <WriteAbout id="sky-chart" what="your chart" />
    </section>
  );
}
