"use client";

import { forwardRef, useState } from "react";
import Link from "next/link";
import { ChartCard } from "@/components/astro/chart-card";
import type { ChartData, PageBody, SaveBody } from "./chart-room";
import styles from "./chart.module.css";

const CARD_PARTS: { key: string; label: string; needsTime?: boolean }[] = [
  { key: "sun", label: "Sun sign" },
  { key: "moon", label: "Moon sign" },
  { key: "rising", label: "Rising sign", needsTime: true },
  { key: "element", label: "Strongest element" },
  { key: "life_path", label: "Life Path number" },
  { key: "planets", label: "The other planets’ signs" },
];

const WHO: { key: "pen_pals" | "everyone"; label: string; seen: string }[] = [
  { key: "pen_pals", label: "My pen pals", seen: "Your pen pals" },
  { key: "everyone", label: "Anyone who visits my page", seen: "Anyone who visits your page" },
];

interface Props {
  data: ChartData;
  username: string;
  /** The chart has a rising sign to show. */
  hasRising: boolean;
  /** Who sees it and what it shows (PUT /api/me/birth-chart). */
  save: (body: SaveBody) => Promise<string | null>;
  /** On or off the page (PUT /api/me/birth-chart/page): the server edits the page, so nothing else on it moves. */
  setPage: (body: PageBody) => Promise<string | null>;
  open: boolean;
  onOpen: (open: boolean) => void;
}

/**
 * "Show my chart on my page": one switch that puts the chart card on the member's Inkwell page and takes it
 * off again, with who sees it, what it shows and how it looks right beside it.
 */
export const PageControl = forwardRef<HTMLElement, Props>(function PageControl(
  { data, username, hasRising, save, setPage, open, onOpen }, ref
) {
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  // "On" means other people can see it there. A card that is on the page for the member alone isn't on yet.
  const shown = data.on_page && data.visibility !== "only_me";
  const who = WHO.find((w) => w.key === data.visibility);

  async function run(action: () => Promise<string | null>, done: string) {
    setBusy(true);
    setNote(null);
    const error = await action();
    setBusy(false);
    setNote(error ?? done);
    return !error;
  }

  async function turnOn(visibility?: "pen_pals" | "everyone") {
    const ok = await run(() => setPage({ on: true, ...(visibility ? { visibility } : {}) }), "It's on your page.");
    if (ok) { setAsking(false); onOpen(true); }
  }

  function toggle() {
    if (busy) return;
    if (shown) { setAsking(false); run(() => setPage({ on: false }), "Taken off your page."); return; }
    // Turning it on for nobody would show nothing: ask who first.
    if (data.visibility === "only_me") { setNote(null); setAsking(true); return; }
    turnOn();
  }

  return (
    <section className={styles.pageControl} id="your-page" ref={ref} aria-label="Your chart on your page">
      <div className={styles.pageRow}>
        <button
          type="button"
          role="switch"
          aria-checked={shown}
          aria-labelledby="chart-page-switch"
          className={styles.switch}
          disabled={busy}
          onClick={toggle}
        >
          <span aria-hidden="true" />
        </button>
        <div className={styles.pageWords}>
          <strong id="chart-page-switch">Show my chart on my page</strong>
          <span className={styles.pageState}>
            {shown ? (
              <>
                On. {who?.seen ?? "People"} can see a small card of your signs.{" "}
                <Link href={`/${username}`}>See your page</Link> · <Link href="/arrange">Move it in Arrange my page</Link>
              </>
            ) : data.on_page ? (
              <>The card is on your page, but only you can see it there. Turn this on to choose who else does.</>
            ) : (
              <>Off. Only you can see your chart. Turning this on adds a small card of your signs to your page.</>
            )}
          </span>
        </div>
        <button type="button" className={styles.pageMore} aria-expanded={open} aria-controls="chart-page-details" onClick={() => onOpen(!open)}>
          {open ? "Close" : "What it shows"}
        </button>
      </div>

      {asking && !shown && (
        <div className={styles.pageAsk} role="group" aria-labelledby="chart-page-ask">
          <p id="chart-page-ask"><strong>Who should see it?</strong> You can change this at any time.</p>
          <div className={styles.pageAskButtons}>
            {WHO.map((w) => (
              <button key={w.key} type="button" className={styles.primary} disabled={busy} onClick={() => turnOn(w.key)}>
                {w.label}
              </button>
            ))}
            <button type="button" className={styles.linkButton} onClick={() => setAsking(false)}>Not now</button>
          </div>
        </div>
      )}

      {open && (
        <div className={styles.share} id="chart-page-details">
          <div>
            {shown && (
              <fieldset className={styles.field}>
                <legend>Who sees it</legend>
                {WHO.map((w) => (
                  <label key={w.key} className={styles.radio}>
                    <input type="radio" name="who" checked={data.visibility === w.key} disabled={busy} onChange={() => run(() => save({ visibility: w.key }), "Saved")} />
                    <span>{w.label}</span>
                  </label>
                ))}
              </fieldset>
            )}
            <fieldset className={styles.field}>
              <legend>What the card shows</legend>
              {CARD_PARTS.filter((p) => !p.needsTime || hasRising).map((part) => (
                <label key={part.key} className={styles.check}>
                  <input
                    type="checkbox"
                    checked={data.show.includes(part.key)}
                    disabled={busy}
                    onChange={(e) => run(() => save({ show: e.target.checked ? [...data.show, part.key] : data.show.filter((s) => s !== part.key) }), "Saved")}
                  />
                  {part.label}
                </label>
              ))}
            </fieldset>
            <p className={styles.fine}>
              The card only ever shows signs and numbers: never degrees, houses or anything about when or where you were
              born. Showing your Sun sign does tell people roughly what time of year your birthday is.
            </p>
          </div>
          <div className={styles.preview}>
            <p className={styles.fine}>{shown ? "How it looks on your page" : "How it would look"}</p>
            <ChartCard card={data.card} own />
          </div>
        </div>
      )}
      <p role="status" className={styles.pageNote}>{note}</p>
    </section>
  );
});
