"use client";

import { useEffect, useState } from "react";
import { skyPromptBase, type SkyPrompt } from "@/lib/astro/sky-prompts";

// The card above the page when an entry was started from the writer's birth
// chart ("Write about this" on /chart). Like a writing prompt's card, it never
// goes into the entry's text. Its words are worked out here, from the writer's
// own chart, each time the card is shown: the entry itself only remembers
// which part of the sky it is about (`entries.writing_prompt`, "sky-mars").

export function SkyPromptCard({
  promptId,
  onClose,
  onUseTitle,
  canUseTitle,
  compact,
}: {
  promptId: string;
  /** Put the card away (and take the mark off the entry). */
  onClose: () => void;
  onUseTitle: (title: string) => void;
  /** The entry has no title yet. */
  canUseTitle: boolean;
  /** A published entry: just say what it was written about. */
  compact?: boolean;
}) {
  // What the server and the first render show: the wording that needs no chart.
  const base = skyPromptBase(promptId);
  const [found, setFound] = useState<SkyPrompt | null>(null);
  // The words worked out for an earlier card don't belong on this one.
  const mine = found?.id === promptId ? found : null;

  useEffect(() => {
    if (compact) return;
    let live = true;
    (async () => {
      try {
        const res = await fetch("/api/me/birth-chart");
        const chart = res.ok ? (await res.json())?.data?.chart : null;
        if (!chart || !live) return;
        // The reading library is large and only this card needs it here.
        const [{ readChart }, { skyPromptFor }, { loadTrio }] = await Promise.all([
          import("@/lib/astro/read"),
          import("@/lib/astro/sky-prompt-text"),
          import("@/lib/astro/trio"),
        ]);
        const reading = readChart(chart);
        const sun = reading.byKey.get("sun")!, moon = reading.byKey.get("moon")!, rising = reading.byKey.get("asc");
        const trio = sun.either || moon.either ? null : await loadTrio(sun.sign, moon.sign, rising ? rising.sign : null).catch(() => null);
        const prompt = skyPromptFor(promptId, reading, trio);
        if (live && prompt) setFound(prompt);
      } catch {
        /* the plain wording stays */
      }
    })();
    return () => { live = false; };
  }, [promptId, compact]);

  if (!base) return null;
  const prompt = mine ?? base;

  return (
    <section className={`prompt-card prompt-card--sky${compact ? " prompt-card--compact" : ""}`} aria-label="Writing prompt from your birth chart">
      <header className="prompt-card-head">
        <span className="prompt-card-label">
          {compact ? "Written about your birth chart" : "From your birth chart"}
          <span className="prompt-card-aside">{prompt.about}</span>
        </span>
        <button type="button" className="prompt-card-close" onClick={onClose}
          aria-label={compact ? "Remove the prompt from this entry" : "Put the prompt away"}
          title={compact ? "Remove the prompt from this entry" : "Put the prompt away"}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <line x1="6" y1="6" x2="18" y2="18" /><line x1="18" y1="6" x2="6" y2="18" />
          </svg>
        </button>
      </header>

      <div className="prompt-card-body" aria-live="polite">
        <h2 className="prompt-card-title">{prompt.title}</h2>
        {!compact && <p className="prompt-card-text">{prompt.prompt}</p>}
      </div>

      {!compact && (
        <>
          <p className="prompt-card-shared">
            Only you see this card, and it isn&rsquo;t part of your entry. Nothing about your chart is shared unless you write it.
          </p>
          <div className="prompt-card-actions">
            {canUseTitle && <button type="button" onClick={() => onUseTitle(prompt.title)}>Use as my title</button>}
            <a href="/chart" target="_blank" rel="noopener">Open your chart ↗</a>
          </div>
        </>
      )}
    </section>
  );
}
