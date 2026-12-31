"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Cedarville_Cursive } from "next/font/google";
import { ENVELOPE_SETTING, ENVELOPE_YEAR, NEW_YEAR_NEWS_ID } from "@/lib/new-year";
import { LATEST_WHATS_NEW_ID, WHATS_NEW } from "@/lib/whats-new";
import { clearWhatsNewHere } from "./whats-new-state";
import styles from "./new-year-envelope.module.css";

// Not preloaded: this sits in the app shell, and only one visit ever needs it.
const hand = Cedarville_Cursive({ weight: "400", subsets: ["latin"], variable: "--ny-hand", display: "swap", preload: false });

/** Pages for looking around. Never over someone writing, or in the middle of reading a post. */
const SHOW_ON = /^\/(feed|explore|gazette|circles|pen-pals|saved|notifications|letters|readers|you)\/?$/;

const ARRIVE_MS = 2200;
/** On screen this long, it has been delivered, opened or not. */
const DELIVERED_MS = 12_000;
/** Fly to the middle and turn over, crack the seal, lift the flap, draw the letter out. */
const STAGES = [["turn", 0], ["crack", 820], ["lift", 1240], ["rise", 1780], ["read", 2620]] as const;
type Stage = (typeof STAGES)[number][0];

const SEEN_KEY = "inkwell-new-year-envelope";
const seenHere = () => {
  try { return localStorage.getItem(SEEN_KEY) === String(ENVELOPE_YEAR); } catch { return false; }
};

function markSeen(whatsNewSeen: string | null) {
  if (seenHere()) return;
  try { localStorage.setItem(SEEN_KEY, String(ENVELOPE_YEAR)); } catch {}
  const settings: Record<string, unknown> = { [ENVELOPE_SETTING]: ENVELOPE_YEAR };
  // The same news also tops "What's new". If it's the only thing they haven't seen there, once is enough.
  // Saved in one go: two saves at the same moment can each overwrite the other.
  if (LATEST_WHATS_NEW_ID === NEW_YEAR_NEWS_ID && whatsNewSeen === WHATS_NEW[1]?.id) {
    settings.whats_new_seen = LATEST_WHATS_NEW_ID;
    clearWhatsNewHere();
  }
  fetch("/api/me", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ settings }),
    keepalive: true,
  }).catch(() => {});
}

/**
 * A sealed letter that slides up once, at a member's next visit, to say the
 * New Year page is here. Opened or put away, it doesn't come back.
 */
export function NewYearEnvelope({ due, name, whatsNewSeen = null }: { due: boolean; name: string; whatsNewSeen?: string | null }) {
  // Whether it was due when the page loaded: saying it's been seen must not make it vanish mid-read.
  const [waiting, setWaiting] = useState(due);
  const [here, setHere] = useState(false);
  const [from, setFrom] = useState<DOMRect | null>(null);
  const resting = useRef<HTMLButtonElement>(null);
  const path = usePathname();
  const allowed = SHOW_ON.test(path);

  // It arrives a moment after the page does, and waits for anything else that's open to close first.
  useEffect(() => {
    if (!waiting || here || !allowed) return;
    let timer = 0;
    let live = true;
    const arrive = async () => {
      if (!live) return;
      if (seenHere()) { setWaiting(false); return; }
      if (document.hidden || document.querySelector('[role="dialog"], [data-floating-layer]')) {
        timer = window.setTimeout(arrive, 2000);
        return;
      }
      const res = await fetch("/api/me/year-pages").catch(() => null);
      const pages = res?.ok ? ((await res.json().catch(() => null))?.data ?? []) : [];
      if (!live) return;
      // They've already written theirs, so there's nothing to tell them.
      if (pages.some((p: { kept?: boolean; year?: number }) => p.kept && p.year === ENVELOPE_YEAR)) {
        markSeen(whatsNewSeen);
        setWaiting(false);
        return;
      }
      setHere(true);
    };
    timer = window.setTimeout(arrive, ARRIVE_MS);
    return () => { live = false; window.clearTimeout(timer); };
  }, [waiting, here, allowed, whatsNewSeen]);

  // Someone who finds the page by themselves doesn't need the letter about it.
  useEffect(() => {
    if (!waiting || !path.startsWith("/new-year")) return;
    markSeen(whatsNewSeen);
    setWaiting(false);
    setFrom(null);
  }, [waiting, path, whatsNewSeen]);

  const shown = waiting && here && allowed;
  useEffect(() => {
    if (!shown || from) return;
    let on = 0;
    const tick = window.setInterval(() => {
      if (document.hidden) return;
      on += 1000;
      if (on >= DELIVERED_MS) { markSeen(whatsNewSeen); window.clearInterval(tick); }
    }, 1000);
    return () => window.clearInterval(tick);
  }, [shown, from, whatsNewSeen]);

  const putAway = useCallback(() => {
    markSeen(whatsNewSeen);
    setFrom(null);
    setWaiting(false);
  }, [whatsNewSeen]);

  if (!shown) return null;
  return createPortal(
    from ? (
      <OpenLetter name={name} from={from} onClose={putAway} />
    ) : (
      <div className={`${styles.resting} ${hand.variable}`} data-new-year-envelope="">
        <button
          ref={resting}
          type="button"
          className={styles.small}
          aria-label="Open a letter from Stanton at Inkwell"
          onClick={() => { markSeen(whatsNewSeen); setFrom(resting.current!.getBoundingClientRect()); }}
        >
          <Front name={name} />
        </button>
        <button type="button" className={styles.away} aria-label="Put the letter away" onClick={putAway}>
          <span aria-hidden="true">{"\u00d7"}</span>
        </button>
      </div>
    ),
    document.body,
  );
}

function OpenLetter({ name, from, onClose }: { name: string; from: DOMRect; onClose: () => void }) {
  const [stage, setStage] = useState<Stage>("turn");
  const [evening, setEvening] = useState(true);
  const box = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const envelope = useRef<HTMLDivElement>(null);
  const reading = stage === "read";

  // Where it starts from: the small envelope, exactly.
  useLayoutEffect(() => {
    const el = envelope.current;
    // Measured once, before it moves: once it's flying, its place says nothing.
    if (!el || el.dataset.ready !== undefined) return;
    const to = el.getBoundingClientRect();
    el.style.setProperty("--fx", `${from.left + from.width / 2 - (to.left + to.width / 2)}px`);
    el.style.setProperty("--fy", `${from.top + from.height / 2 - (to.top + to.height / 2)}px`);
    el.style.setProperty("--fs", String(from.width / to.width));
    el.dataset.ready = "";
  }, [from]);

  useEffect(() => {
    const h = new Date().getHours();
    setEvening(h >= 17 || h < 5);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setStage("read"); return; }
    const timers = STAGES.map(([s, at]) => window.setTimeout(() => setStage((now) => (now === "read" ? now : s)), at));
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, []);

  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    box.current?.focus({ preventScroll: true });
    return () => back?.focus?.({ preventScroll: true });
  }, []);
  useEffect(() => { if (reading) sheet.current?.focus({ preventScroll: true }); }, [reading]);

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") { e.stopPropagation(); onClose(); return; }
    if (e.key !== "Tab") return;
    // Tab stays with the letter while it's open.
    const stops = [...(sheet.current?.querySelectorAll<HTMLElement>("a, button") ?? [])];
    if (!stops.length) { e.preventDefault(); return; }
    const at = stops.indexOf(document.activeElement as HTMLElement);
    const next = e.shiftKey ? (at <= 0 ? stops.length - 1 : at - 1) : at === stops.length - 1 ? 0 : at + 1;
    e.preventDefault();
    stops[next].focus();
  }

  return (
    <div
      ref={box}
      role="dialog"
      aria-modal="true"
      aria-label="A letter from Stanton at Inkwell"
      tabIndex={-1}
      className={`${styles.layer} ${hand.variable}`}
      data-stage={stage}
      onKeyDown={onKeyDown}
      // While it's opening, a tap goes straight to the letter. Once it's open, a tap beside it puts it away.
      onClick={(e) => {
        if (!reading) setStage("read");
        else if (e.target === e.currentTarget) onClose();
      }}
    >
      <div ref={envelope} className={styles.envelope} aria-hidden="true">
        <div className={styles.front}><Front name={name} /></div>
        <div className={styles.back}><Back /></div>
      </div>

      {reading && (
        <div ref={sheet} tabIndex={-1} className={styles.sheet}>
          <Phases />
          <p>Hey {name}!</p>
          <p>I made something for the turn of the year and wanted you to have it.</p>
          <p>
            It{"\u2019"}s ten quiet minutes under a big moon. You look back at 2026, write down what you{"\u2019"}re done
            carrying and watch it burn (really, we never save it). Then you put what you want from 2027 on paper.
          </p>
          <p>It{"\u2019"}s private, and if you like, Inkwell brings it back to you next December 31.</p>
          <p>Happy New Year!</p>
          <p className={styles.signed}>Stanton</p>
          <div className={styles.choices}>
            <Link href="/new-year" className={styles.begin}>Begin</Link>
            <button type="button" className={styles.later} onClick={onClose}>{evening ? "Not tonight" : "Not today"}</button>
          </div>
          <p className={styles.where}>It{"\u2019"}s in the menu through January.</p>
        </div>
      )}
    </div>
  );
}

/* ── The drawings ──────────────────────────────────────────────────────── */

const W = 290, H = 200;

/** Addressed by hand, with a moon for a stamp. */
function Front({ name }: { name: string }) {
  const size = Math.max(17, Math.min(36, 340 / Math.max(name.length, 1)));
  return (
    <span className={styles.face}>
      <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        <rect x="0.5" y="0.5" width={W - 1} height={H - 1} rx="5" fill="#f6ecd6" stroke="#d3bf97" />
        <path d={`M4 5L${W / 2} 96L${W - 4} 5`} fill="none" stroke="#e6d6b2" strokeWidth="1.2" />
        <g transform="translate(226 16)">
          <path d={stampEdge(46, 56)} fill="#fffaf0" stroke="#d9c8a4" strokeWidth="0.6" />
          <rect x="5" y="5" width="36" height="46" fill="#16224c" />
          <circle cx="23" cy="24" r="10.5" fill="#f7e9c0" />
          <circle cx="20" cy="21" r="2.6" fill="#ddcfa6" /><circle cx="27" cy="26" r="2" fill="#ddcfa6" /><circle cx="21" cy="29" r="1.4" fill="#ddcfa6" />
          <circle cx="10" cy="12" r="0.8" fill="#fff" /><circle cx="36" cy="14" r="0.7" fill="#fff" /><circle cx="35" cy="36" r="0.6" fill="#fff" />
          <path d="M5 42h36M9 45.500h28M14 48.500h18" stroke="#5b74b8" strokeWidth="1" />
        </g>
        <g fill="none" stroke="#5a6791" strokeWidth="1.1" opacity="0.6">
          <circle cx="203" cy="44" r="19" /><circle cx="203" cy="44" r="14" strokeWidth="0.7" />
          <path d="M221 36q7-4 14 0t14 0t14 0M222 44q7-4 14 0t14 0t14 0M221 52q7-4 14 0t14 0t14 0" />
        </g>
        <text x="203" y="42" textAnchor="middle" fontSize="7" fill="#5a6791" opacity="0.8" fontFamily="Georgia, serif">31 DEC</text>
        <text x="203" y="51" textAnchor="middle" fontSize="7" fill="#5a6791" opacity="0.8" fontFamily="Georgia, serif">2026</text>
      </svg>
      <span className={styles.address} style={{ "--size": size } as React.CSSProperties}>{name}</span>
    </span>
  );
}

function Back() {
  const tip = 112;
  return (
    <>
      {/* The inside, lined with a night sky */}
      <svg viewBox={`0 0 ${W} ${H}`} className={styles.inside}>
        <rect x="0.5" y="0.5" width={W - 1} height={H - 1} rx="5" fill="#131d44" stroke="#d3bf97" />
        <Stars seed={5} h={H} />
      </svg>
      <span className={styles.peek} />
      <svg viewBox={`0 0 ${W} ${H}`} className={styles.pocket}>
        <path d={`M0.500 0.500L${W / 2} 100L0.500 ${H - 4}Z`} fill="#eddfc0" stroke="#d3bf97" strokeWidth="0.8" />
        <path d={`M${W - 0.5} 0.500L${W / 2} 100L${W - 0.5} ${H - 4}Z`} fill="#eddfc0" stroke="#d3bf97" strokeWidth="0.8" />
        <path d={`M0.500 ${H - 5}Q0.500 ${H - 0.5} 5 ${H - 0.5}H${W - 5}Q${W - 0.5} ${H - 0.5} ${W - 0.5} ${H - 5}L${W / 2 + 8} 95Q${W / 2} 88 ${W / 2 - 8} 95Z`} fill="#f6ecd6" stroke="#d3bf97" strokeWidth="0.8" />
      </svg>
      <span className={styles.flap}>
        <svg viewBox={`0 0 ${W} ${tip + 4}`} className={styles.flapOut}>
          <path d={`M1 1H${W - 1}L${W / 2 + 9} ${tip - 6}Q${W / 2} ${tip + 2} ${W / 2 - 9} ${tip - 6}Z`} fill="#f2e6cb" stroke="#cdb78c" strokeWidth="0.9" />
        </svg>
        <svg viewBox={`0 0 ${W} ${tip + 4}`} className={styles.flapIn}>
          <path d={`M1 1H${W - 1}L${W / 2 + 9} ${tip - 6}Q${W / 2} ${tip + 2} ${W / 2 - 9} ${tip - 6}Z`} fill="#f2e6cb" stroke="#cdb78c" strokeWidth="0.9" />
          <path d={`M16 1H${W - 16}L${W / 2 + 7} ${tip - 16}Q${W / 2} ${tip - 9} ${W / 2 - 7} ${tip - 16}Z`} fill="#131d44" />
          <Stars seed={11} h={64} inset={62} />
        </svg>
      </span>
      <span className={`${styles.wax} ${styles.waxLeft}`}><Wax /></span>
      <span className={`${styles.wax} ${styles.waxRight}`}><Wax /></span>
    </>
  );
}

function Stars({ seed, h, inset = 12 }: { seed: number; h: number; inset?: number }) {
  return (
    <g fill="#f3e6bd">
      {Array.from({ length: 26 }, (_, i) => {
        const a = (Math.sin((i + 1) * 12.9898 * seed) * 43758.5453) % 1, b = (Math.sin((i + 1) * 78.233 * seed) * 12543.123) % 1;
        return <circle key={i} cx={(inset + Math.abs(a) * (W - inset * 2)).toFixed(1)} cy={(8 + Math.abs(b) * (h - 16)).toFixed(1)} r={i % 6 === 0 ? 1.3 : 0.7} opacity={i % 3 ? 0.55 : 0.9} />;
      })}
    </g>
  );
}

/** The seal the page itself is closed with. */
function Wax() {
  const blob = (r: number, seed: number) => `M${Array.from({ length: 31 }, (_, i) => {
    const a = (i / 30) * Math.PI * 2;
    const rr = r * (1 + Math.sin(a * 3 + seed) * 0.045 + Math.sin(a * 5 + seed * 1.7) * 0.03 + Math.sin(a * 9 + seed * 0.3) * 0.018);
    return `${(50 + Math.cos(a) * rr).toFixed(2)},${(50 + Math.sin(a) * rr).toFixed(2)}`;
  }).join("L")}Z`;
  const outer = blob(43, 1.3), inner = blob(31, 4.1);
  return (
    <svg viewBox="0 0 100 100">
      <path d={outer} fill="#5d1220" opacity="0.5" transform="translate(1.2 2.2)" />
      <path d={outer} fill="#a32638" />
      <path d={inner} fill="none" stroke="#6d1526" strokeWidth="2.4" opacity="0.8" />
      <path d="M57 34a18 18 0 1 0 0 32a21 21 0 0 1 0-32z" fill="#6d1526" />
      <ellipse cx="35" cy="29" rx="11" ry="5.5" fill="#fff" opacity="0.16" transform="rotate(-30 35 29)" />
    </svg>
  );
}

/** Full, going, dark, coming back, full: the evening in five moons. */
function Phases() {
  const r = 7;
  const lit = (x: number, side: 1 | -1) => `M${x} ${10 - r}A${r} ${r} 0 0 ${side === 1 ? 1 : 0} ${x} ${10 + r}Z`;
  return (
    <svg viewBox="0 0 140 20" className={styles.phases} aria-hidden="true">
      {[14, 42, 70, 98, 126].map((x) => <circle key={x} cx={x} cy="10" r={r} fill="none" stroke="#8a7440" strokeWidth="0.9" />)}
      <circle cx="14" cy="10" r={r} fill="#d9b659" /><path d={lit(42, -1)} fill="#d9b659" /><path d={lit(98, 1)} fill="#d9b659" /><circle cx="126" cy="10" r={r} fill="#d9b659" />
    </svg>
  );
}

/** A stamp's torn edge. */
function stampEdge(w: number, h: number): string {
  const step = 4, r = 1.35;
  let d = "M0 0";
  const side = (n: number, dx: number, dy: number) => {
    const len = Math.abs(n), teeth = Math.floor(len / step), gap = len / teeth;
    for (let i = 0; i < teeth; i++) {
      const lead = (gap - r * 2) / 2;
      d += `l${(dx * lead).toFixed(2)} ${(dy * lead).toFixed(2)}a${r} ${r} 0 0 0 ${(dx * r * 2).toFixed(2)} ${(dy * r * 2).toFixed(2)}l${(dx * lead).toFixed(2)} ${(dy * lead).toFixed(2)}`;
    }
  };
  side(w, 1, 0); side(h, 0, 1); side(w, -1, 0); side(h, 0, -1);
  return `${d}Z`;
}
