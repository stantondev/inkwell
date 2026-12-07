"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { FloatingPopup } from "@/components/floating-popup";
import { HOLIDAY_PROMPTS } from "@/lib/holiday-prompts";
import { trackFeature } from "@/lib/usage";
import { useSeason } from "./season-context";
import { playFlurry } from "./holiday-atmosphere";
import { askForTilt } from "./snow-tilt";
import { turnOffDecorations } from "./turn-off";

const HINT_KEY = "inkwell-season-hint:christmas-2026";
const OPENED_KEY = "inkwell-advent-opened:2026";
const DOORS = HOLIDAY_PROMPTS.length;

/**
 * December's advent calendar: a little parcel beside the logo (sidebar,
 * phone top bar, signed-out header). Behind each day's door is something to
 * write about. Doors open on their day in the reader's own time zone and
 * stay open; nothing counts them or says one was missed.
 */
export function AdventCalendar({ signedIn, className = "" }: { signedIn: boolean; className?: string }) {
  const season = useSeason();
  if (season !== "christmas") return null;
  return <AdventButton signedIn={signedIn} className={className} />;
}

/** The latest door that's open today: the day of the month in December, all of them otherwise. */
function latestDoor(): number {
  const now = new Date();
  return now.getMonth() === 11 ? Math.min(now.getDate(), DOORS) : DOORS;
}

function readOpened(): number[] {
  try {
    const v = JSON.parse(localStorage.getItem(OPENED_KEY) || "[]");
    return Array.isArray(v) ? v.filter((n) => Number.isInteger(n) && n >= 1 && n <= DOORS) : [];
  } catch {
    return [];
  }
}

function AdventButton({ signedIn, className }: { signedIn: boolean; className: string }) {
  const btn = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [hint, setHint] = useState(false);
  const [door, setDoor] = useState<number | null>(null);
  const [latest, setLatest] = useState(DOORS);
  const [opened, setOpened] = useState<number[]>([]);
  const [bounce, setBounce] = useState(0);

  // The one-time "there's a calendar here" note, on whichever copy is on screen.
  useEffect(() => {
    let seen = false;
    try {
      seen = localStorage.getItem(HINT_KEY) === "1";
    } catch {
      seen = true;
    }
    if (seen) return;
    const show = setTimeout(() => {
      const el = btn.current;
      if (!el || el.getClientRects().length === 0) return;
      setHint(true);
      try {
        localStorage.setItem(HINT_KEY, "1");
      } catch {
        /* fine: it just shows again next time */
      }
    }, 2200);
    return () => clearTimeout(show);
  }, []);

  useEffect(() => {
    if (!hint) return;
    const t = setTimeout(() => setHint(false), 10000);
    return () => clearTimeout(t);
  }, [hint]);

  const toggle = () => {
    setHint(false);
    setBounce((b) => b + 1);
    setDoor(null);
    setLatest(latestDoor());
    setOpened(readOpened());
    setOpen((o) => !o);
  };

  const openDoor = (n: number) => {
    setDoor(n);
    trackFeature("advent_calendar");
    if (!opened.includes(n)) {
      const next = [...opened, n];
      setOpened(next);
      try {
        localStorage.setItem(OPENED_KEY, JSON.stringify(next));
      } catch {
        /* the door still opens */
      }
    }
  };

  const flurry = () => {
    setOpen(false);
    // On a phone the snow follows the way it's held. An iPhone has to be
    // asked, and only a tap may ask, so this is where it happens.
    const tilt = askForTilt();
    // Let the popup close before the snow comes down.
    setTimeout(async () => playFlurry((await tilt) ? "Let it snow! Now tilt your phone." : "Let it snow!"), 120);
  };

  return (
    <>
      <button
        ref={btn}
        type="button"
        className={`tot-button advent-button ${className}`}
        onClick={toggle}
        aria-label="Advent calendar"
        aria-expanded={open}
        title="Advent calendar"
      >
        <span key={bounce} className={bounce ? "tot-bounce" : undefined}>
          <Parcel />
        </span>
      </button>

      <FloatingPopup anchorRef={btn} open={hint && !open} onClose={() => setHint(false)} placement="bottom" className="tot-hint advent-hint">
        <button type="button" className="tot-hint-inner" onClick={toggle}>
          <strong>Happy holidays from Inkwell!</strong>
          <span>There&rsquo;s a door to open every day until the 25th.</span>
        </button>
      </FloatingPopup>

      <FloatingPopup anchorRef={btn} open={open} onClose={() => setOpen(false)} placement="bottom" className="tot-popup advent-popup">
        <div role="dialog" aria-label="Advent calendar">
          {door === null ? (
            <>
              <div className="tot-ask-head">
                <Parcel size={44} />
                <div>
                  <p className="tot-title">The advent calendar</p>
                  <p className="tot-sub">A door a day. Behind each, something to write about.</p>
                </div>
              </div>
              <div className="advent-grid">
                {Array.from({ length: DOORS }, (_, i) => i + 1).map((n) => {
                  const shut = n > latest;
                  const cls = `advent-door${n === latest ? " advent-door-today" : ""}${opened.includes(n) ? " advent-door-opened" : ""}`;
                  return (
                    <button
                      key={n}
                      type="button"
                      className={cls}
                      disabled={shut}
                      onClick={() => openDoor(n)}
                      aria-label={shut ? `Door ${n}, opens December ${n}` : `Open door ${n}`}
                      title={shut ? `Opens December ${n}` : undefined}
                    >
                      {n}
                    </button>
                  );
                })}
              </div>
              <button type="button" className="advent-flurry" onClick={flurry}>
                Shake the snow globe
              </button>
            </>
          ) : (
            <DoorCard n={door} signedIn={signedIn} onBack={() => setDoor(null)} onGo={() => setOpen(false)} />
          )}
          <button type="button" className="tot-off" onClick={() => turnOffDecorations(signedIn)}>
            Turn off seasonal decorations
          </button>
        </div>
      </FloatingPopup>
    </>
  );
}

function DoorCard({ n, signedIn, onBack, onGo }: { n: number; signedIn: boolean; onBack: () => void; onGo: () => void }) {
  const p = HOLIDAY_PROMPTS[n - 1];
  return (
    <div className="tot-treat">
      <p className="tot-treat-label">Behind door {n}</p>
      <div className="advent-card">
        <p className="tot-treat-title">{p.title}</p>
        <p className="tot-treat-body">{p.body}</p>
      </div>
      <div className="tot-treat-actions">
        {signedIn ? (
          <Link href={`/editor?prompt=holidays&n=${n - 1}`} className="tot-write" onClick={onGo}>
            Write about this
          </Link>
        ) : (
          <Link href="/get-started" className="tot-write" onClick={onGo}>
            Join Inkwell to write it
          </Link>
        )}
        <button type="button" className="tot-another" onClick={onBack}>
          Back to the doors
        </button>
      </div>
    </div>
  );
}

/** A small wrapped parcel. */
function Parcel({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="advent-parcel">
      <rect x="5" y="13" width="22" height="15" rx="1.5" className="advent-parcel-box" />
      <rect x="3.5" y="9" width="25" height="6" rx="1.5" className="advent-parcel-lid" />
      <rect x="14" y="9" width="4" height="19" className="advent-parcel-ribbon" />
      <path
        className="advent-parcel-ribbon"
        d="M16 9C13 3.5 7.6 3 7.4 6.2C7.2 8.6 12 9.2 16 9ZM16 9C19 3.5 24.4 3 24.6 6.2C24.8 8.6 20 9.2 16 9Z"
      />
      <circle cx="16" cy="8.6" r="1.7" className="advent-parcel-knot" />
    </svg>
  );
}
