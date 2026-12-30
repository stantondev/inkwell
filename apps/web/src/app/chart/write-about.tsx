"use client";

import { createContext, useContext } from "react";
import Link from "next/link";
import type { SkyPrompt } from "@/lib/astro/sky-prompts";
import { openJotAbout } from "@/lib/stickies";
import { trackFeature } from "@/lib/usage";
import styles from "./chart.module.css";

/** The prompt for a part of this chart (lib/astro/sky-prompt-text.ts), handed down from the chart page. */
export const SkyPrompts = createContext<(id: string) => SkyPrompt | null>(() => null);

/**
 * "Write about this": opens the entry editor with a prompt card above the page, built from this part of the
 * chart, or the sticky composer for a short thought. The prompt is never put into what the member writes, and
 * nothing is shared unless they write it and choose who reads it.
 */
export function WriteAbout({ id, what = "this" }: { id: string; what?: string }) {
  const prompt = useContext(SkyPrompts)(id);
  if (!prompt) return null;
  return (
    <p className={styles.write}>
      <Link href={`/editor?prompt=${id}`} className={styles.writeLink} title={prompt.prompt}>
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 20l1-4.5L16.5 4a2.1 2.1 0 013 3L8 18.5 4 20z" /><path d="M14.5 6l3 3" />
        </svg>
        Write about {what}
      </Link>
      <button
        type="button"
        className={styles.writeJot}
        onClick={() => {
          trackFeature("chart_write");
          openJotAbout({ id, label: prompt.about, text: prompt.prompt });
        }}
      >
        Jot a sticky
      </button>
    </p>
  );
}
