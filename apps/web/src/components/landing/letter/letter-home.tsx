"use client";

/**
 * The home page as a letter. The first screen is a sealed envelope on a desk;
 * scrolling turns it over, breaks the seal, lifts the flap and unfolds the
 * letter, which then carries on down the page as ordinary content.
 *
 * How the opening works: the envelope sits in a sticky "stage" inside a tall
 * wrapper. Scroll position through the wrapper becomes one number, 0 to 1,
 * and `apply()` turns it into a handful of CSS variables on the stage. The
 * page scrolls natively the whole time; nothing takes the wheel away.
 *
 * With motion off (the switch, or the system's reduced-motion setting) the
 * wrapper collapses to one screen with the envelope at rest, and the opening
 * lines appear as plain text at the top of the letter.
 */

import Link from "next/link";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import styles from "./letter.module.css";
import { ThemeSong } from "@/components/theme-song";

export interface LetterEntry {
  id: string;
  title: string;
  excerpt: string;
  url: string;
  name: string;
  username: string;
}

export interface LetterStamp {
  type: string;
  url: string;
  label: string;
  description: string;
}

export interface LetterPricing {
  billsSentence: string | null;
  plusPoints: { title: string; detail: string }[];
  plusExtras: string;
  /** null once every founding seat is taken. */
  founding: {
    price: string;
    seats: string;
    note: string | null;
    /** Seats taken so far; null when the count couldn't be read (no chart then). */
    sold: number | null;
    cap: number;
    /** "three" when the price is about three years of membership, else null. */
    years: string | null;
  } | null;
}

interface Props {
  entries: LetterEntry[];
  stamps: LetterStamp[];
  pricing: LetterPricing | null;
  dateLong: string;
  postmark: [string, string];
  signedIn: boolean;
  handClass: string;
}

type Motion = "on" | "off";
const MOTION_KEY = "inkwell-letter-motion";

// The motion setting: the reader's own choice wins (remembered on this
// device); otherwise it follows the system's reduced-motion setting.
let motionChoice: Motion | null = null;
const motionListeners = new Set<() => void>();

function readMotion(): Motion {
  if (motionChoice) return motionChoice;
  try {
    const saved = window.localStorage.getItem(MOTION_KEY);
    if (saved === "on" || saved === "off") return saved;
  } catch {}
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "off" : "on";
}

function subscribeMotion(onChange: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  motionListeners.add(onChange);
  mq.addEventListener("change", onChange);
  return () => {
    motionListeners.delete(onChange);
    mq.removeEventListener("change", onChange);
  };
}

function toggleMotion() {
  motionChoice = readMotion() === "on" ? "off" : "on";
  try {
    window.localStorage.setItem(MOTION_KEY, motionChoice);
  } catch {}
  motionListeners.forEach((l) => l());
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const outCubic = (t: number) => 1 - Math.pow(1 - t, 3);

// The home page's own lines (components/landing/features-section.tsx).
const ENCLOSURES = [
  {
    kind: "journal",
    title: "Your Journal",
    body: "A rich text editor with moods, music, postage stamps from readers, inks, cover images, and distraction-free writing mode. Import from WordPress, Medium, or Substack.",
  },
  {
    kind: "space",
    title: "Your Space",
    body: "Eight unique themes, custom colors, fonts, layouts, background images, music players, and custom HTML/CSS. Make your profile truly yours.",
  },
  {
    kind: "penpals",
    title: "Your Pen Pals",
    body: "Follow writers on Inkwell — and across the fediverse. Your journal connects to Mastodon, Ghost, and the open social web via ActivityPub.",
  },
  {
    kind: "rules",
    title: "Your Rules",
    body: "No ads. No algorithm. No tracking. Per-entry privacy controls, friend filters, and complete data portability. You own your words.",
  },
] as const;

const FREE_LIST = [
  "Unlimited public and private entries",
  "25 drafts at a time and 100 MB of images",
  "Import from LiveJournal, WordPress, Substack & more",
  "Followable from Mastodon and Bluesky",
  "Email newsletter up to 500 subscribers",
  "12 Looks for your page, privacy controls & RSS",
  "See how many people read you",
  "Export everything, any time",
];

const FOUNDING_LIST = [
  "Plus for as long as Inkwell runs",
  "A numbered Founding Member badge",
  "Never billed again",
  "Helps keep Inkwell independent",
];

export function LetterHome({ entries, stamps, pricing, dateLong, postmark, signedIn, handClass }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const envRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const motion = useSyncExternalStore<Motion>(subscribeMotion, readMotion, () => "on");

  const firstClass = stamps.find((s) => s.type === "first_class") ?? stamps[0];
  const start = signedIn ? { href: "/editor", label: "Write an entry" } : { href: "/get-started", label: "Start writing" };
  // A member reading the letter at /letter is already in: the plan buttons
  // go to the editor and to billing, never back to the sign-up form.
  const plans = signedIn
    ? {
        free: { href: "/editor", label: "Write an entry" },
        member: { href: "/settings/billing", label: "Become a member" },
        founding: { href: "/settings/billing", label: "Become a Founding Member" },
      }
    : {
        free: { href: "/get-started?plan=free", label: "Start for free" },
        member: { href: "/get-started?plan=plus", label: "Become a member" },
        founding: { href: "/get-started?plan=founding", label: "Become a Founding Member" },
      };

  // ── The opening: scroll position → CSS variables on the stage ──────────
  useEffect(() => {
    const wrap = wrapRef.current;
    const stage = stageRef.current;
    const inner = innerRef.current;
    const env = envRef.current;
    const sheet = sheetRef.current;
    if (!wrap || !stage || !inner || !env || !sheet) return;

    let m = { W: 0, S: 0, E: 1, EH: 1, L: 1, PH: 1 };
    let cur = 0;
    let target = 0;
    let raf = 0;
    let last = 0;
    let navH = 0;

    const measure = () => {
      // Whatever sits above the envelope when the page is at the top (the
      // site's own bar) stays on screen, so the stage pins just beneath it.
      navH = Math.min(140, Math.max(0, Math.round(wrap.getBoundingClientRect().top + window.scrollY)));
      rootRef.current?.style.setProperty("--navH", `${navH}px`);
      m = {
        W: inner.clientWidth,
        S: inner.clientHeight,
        E: env.offsetWidth || 1,
        EH: env.offsetHeight || 1,
        L: sheet.offsetWidth || 1,
        PH: sheet.offsetHeight || 1,
      };
    };

    const apply = (p: number) => {
      const wide = m.W >= 900;
      const settle = inOut(seg(p, 0.03, 0.2)); // envelope comes to the middle
      const hero = seg(p, 0.01, 0.12); // headline steps aside
      const flip = inOut(seg(p, 0.1, 0.3)); // address side → seal side
      const seal = outCubic(seg(p, 0.31, 0.37));
      const flap = inOut(seg(p, 0.37, 0.5));
      const slide = inOut(seg(p, 0.48, 0.63)); // letter rises out of the pocket
      const fwd = inOut(seg(p, 0.61, 0.77)); // letter comes forward, envelope drops away
      const unfold = inOut(seg(p, 0.74, 0.93));
      const paper = seg(p, 0.8, 0.95); // the desk gives way to the page

      const x0 = wide ? Math.min(0.23 * m.W, 340) : 0;
      const y0 = wide ? 0.02 * m.S : 0.23 * m.S;
      const yMid = 0.3 * m.EH;
      const s0 = (0.9 * m.E) / m.L; // the folded letter, sized to fit the envelope
      const yIn = yMid + 0.04 * m.EH;
      const yOut = yIn - 0.9 * m.EH;

      const set = (k: string, v: string) => stage.style.setProperty(k, v);
      set("--envX", `${lerp(x0, 0, settle).toFixed(1)}px`);
      set("--envY", `${(lerp(y0, yMid, settle) + fwd * m.S * 0.9).toFixed(1)}px`);
      set("--envS", (1 + 0.06 * Math.sin(Math.PI * flip)).toFixed(4));
      set("--envO", (1 - seg(fwd, 0.55, 1)).toFixed(3));
      set("--tilt", `${lerp(wide ? -5 : -3, 0, settle).toFixed(2)}deg`);
      set("--flip", `${(flip * 180).toFixed(2)}deg`);
      set("--seal", seal.toFixed(3));
      set("--flap", `${(flap * 180).toFixed(2)}deg`);
      set("--flapShade", (1 - flap).toFixed(3));
      set("--sheetS", lerp(s0, 1, fwd).toFixed(4));
      set("--sheetY", `${(lerp(lerp(yIn, yOut, slide), 0, fwd) - m.PH * unfold).toFixed(1)}px`);
      set("--fold", `${(178 * (1 - unfold)).toFixed(2)}deg`);
      set("--crease", (0.12 + 0.88 * (1 - unfold)).toFixed(3));
      set("--paperO", paper.toFixed(3));
      set("--heroO", (1 - hero).toFixed(3));
      set("--heroShift", `${(-28 * hero).toFixed(1)}px`);
      // A 3D-folded element can't be faded (opacity would flatten it), so the
      // letter is simply not drawn until the flap starts to lift.
      // Fully open, the three panels hand over to one unsliced copy ("flat").
      stage.dataset.sheet = flap > 0 ? (unfold >= 1 ? "flat" : "on") : "off";
      stage.dataset.hero = hero >= 1 ? "gone" : "here";
    };

    const readTarget = () => {
      if (motion === "off") return 0;
      const dist = wrap.offsetHeight - stage.offsetHeight;
      return dist > 0 ? clamp01((navH - wrap.getBoundingClientRect().top) / dist) : 0;
    };

    // Ease toward the scroll position so a notched mouse wheel doesn't
    // stutter. Timed, not per-frame, so it feels the same at any frame rate.
    const tick = (now: number) => {
      raf = 0;
      const dt = last ? Math.min(now - last, 250) : 16;
      last = now;
      const d = target - cur;
      cur = Math.abs(d) < 0.0005 ? target : cur + d * (1 - Math.exp(-dt / 85));
      apply(cur);
      if (cur !== target) raf = requestAnimationFrame(tick);
      else last = 0;
    };
    const onScroll = () => {
      target = readTarget();
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const snap = () => {
      measure();
      cur = target = readTarget();
      apply(cur);
    };

    snap();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", snap);
    const ro = new ResizeObserver(snap);
    ro.observe(inner);
    document.fonts?.ready.then(snap).catch(() => {});

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", snap);
      ro.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, [motion]);

  // ── The rest of the letter: things arrive as they scroll into view ─────
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    root.dataset.ready = "1";
    const io = new IntersectionObserver(
      (hits) => {
        for (const hit of hits) {
          if (!hit.isIntersecting) continue;
          hit.target.setAttribute("data-in", "1");
          io.unobserve(hit.target);
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -5% 0px" },
    );
    root.querySelectorAll("[data-reveal]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div ref={rootRef} className={`${styles.root} ${handClass}`} data-motion={motion}>
      {/* ── The envelope ─────────────────────────────────────────────── */}
      <section ref={wrapRef} className={styles.wrap} aria-label="A letter for you">
        <div ref={stageRef} className={styles.stage} data-sheet="off" data-hero="here">
          <div className={styles.paperBg} aria-hidden="true" />
          <div ref={innerRef} className={styles.inner}>
            <div className={styles.hero}>
              <h1 className={styles.h1}>
                <span>Your journal.</span> <span>Your pen pals.</span> <span>Your space.</span>
              </h1>
              <p className={styles.motto}>Come for the writing. Stay for the people.</p>
              <p className={styles.sub}>
                A social journaling platform with the warmth of the early web, rebuilt for the open social web with no
                algorithm and no ads.
              </p>
              <div className={styles.ctas}>
                <Link href={start.href} className={styles.ctaPrimary}>
                  {start.label}
                </Link>
                <Link href="/explore" className={styles.ctaGhost}>
                  Read the feed
                </Link>
              </div>
              <p className={styles.badge}>Free forever &middot; connected to Mastodon &middot; no ads, ever</p>
            </div>

            <div className={styles.scene} aria-hidden="true">
              <div className={`${styles.layer} ${styles.envShadow}`} />

              {/* Seal side, back layer: the lining, and the flap once it's open */}
              <div ref={envRef} className={`${styles.layer} ${styles.back} ${styles.envInside}`}>
                <div className={styles.flapOpen}>
                  <svg viewBox="0 0 100 38" preserveAspectRatio="none">
                    <path d="M0,38 L50,0 L100,38 Z" />
                  </svg>
                </div>
              </div>

              {/* The letter, folded in three */}
              <div ref={sheetRef} className={styles.sheet}>
                <div className={`${styles.face} ${styles.face1}`}>
                  <div className={styles.slice} style={{ top: "0%" }}>
                    <Opening dateLong={dateLong} />
                  </div>
                </div>
                <div className={`${styles.fold} ${styles.fold2}`}>
                  <div className={`${styles.face} ${styles.face2}`}>
                    <div className={styles.slice} style={{ top: "-100%" }}>
                      <Opening dateLong={dateLong} />
                    </div>
                  </div>
                  <div className={`${styles.fold} ${styles.fold3}`}>
                    <div className={`${styles.face} ${styles.face3}`}>
                      <div className={styles.slice} style={{ top: "-200%" }}>
                        <Opening dateLong={dateLong} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Seal side, front layer: the pocket, the closed flap, the seal */}
              <div className={`${styles.layer} ${styles.back} ${styles.envPocket}`}>
                <svg className={styles.pocketSvg} viewBox="0 0 100 64" preserveAspectRatio="none">
                  <path className={styles.pocketFill} d="M0,0 L50,36 L100,0 L100,64 L0,64 Z" />
                  <path className={styles.pocketSeam} d="M0,64 L50,36 L100,64" />
                  <path className={styles.pocketEdge} d="M0,0 L50,36 L100,0" />
                </svg>
                <div className={styles.sealHalf} data-half="bottom">
                  <Seal />
                </div>
                <div className={styles.flapShade} />
                <div className={styles.flapClosed}>
                  <svg viewBox="0 0 100 38" preserveAspectRatio="none">
                    <path className={styles.flapFill} d="M0,0 L100,0 L50,38 Z" />
                    <path className={styles.pocketEdge} d="M0,0 L50,38 L100,0" />
                  </svg>
                  <div className={styles.sealHalf} data-half="top">
                    <Seal />
                  </div>
                </div>
              </div>

              {/* Address side */}
              <div className={`${styles.layer} ${styles.front} ${styles.envFront}`}>
                <p className={styles.returnAddr}>
                  Inkwell
                  <br />
                  <span>the open social web</span>
                </p>
                <div className={styles.postage}>
                  <Postmark day={postmark[0]} year={postmark[1]} />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className={styles.postageStamp} src={firstClass.url} alt="" width={80} height={96} draggable={false} />
                </div>
                <p className={styles.address}>
                  To you,
                  <br />
                  wherever you&rsquo;re reading this
                </p>
              </div>
            </div>

            <p className={styles.hint} aria-hidden="true">
              Scroll to open
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 5l4 4 4-4" />
              </svg>
            </p>
          </div>
        </div>
      </section>

      {/* ── The letter ───────────────────────────────────────────────── */}
      <article id="letter" className={styles.letter}>
        {/* The opening lines as real text: read aloud by screen readers always,
            and shown on the page when the envelope isn't animating. */}
        <div className={`${styles.col} ${styles.openingStatic}`}>
          <Opening dateLong={dateLong} real />
        </div>

        <section className={`${styles.section} ${styles.sectionFirst}`} aria-label="Features">
          <div className={styles.col}>
            <p className={styles.lead} data-reveal="up">I&rsquo;ve enclosed four things.</p>
            <p className={styles.eyebrow}>What makes Inkwell different</p>
            <InkHeading>Everything you need to write, connect, and express</InkHeading>
          </div>
          <div className={`${styles.wideCol} ${styles.slips}`}>
            {ENCLOSURES.map((e, i) => (
              <div key={e.kind} className={styles.slip} data-kind={e.kind} data-reveal="slip" style={{ "--d": i } as React.CSSProperties}>
                {e.kind === "space" && (
                  <div className={styles.swatches} aria-hidden="true">
                    {["#2d4a8a", "#7a3b3b", "#3f6b4f", "#a7772a", "#5b4a8a", "#2f6f7a", "#8a4a6b", "#3a3f4a"].map((c) => (
                      <span key={c} style={{ background: c }} />
                    ))}
                  </div>
                )}
                <p className={styles.slipNo}>Enclosure {["one", "two", "three", "four"][i]}</p>
                <h3 className={styles.slipTitle}>{e.title}</h3>
                <p className={styles.slipBody}>{e.body}</p>
                {e.kind === "rules" && (
                  <span className={styles.rubber} aria-hidden="true">
                    Yours
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>

        {entries.length > 0 && (
          <section className={styles.section} aria-label="Community entries">
            <div className={styles.col}>
              <p className={styles.lead} data-reveal="up">Here&rsquo;s what some of your future neighbors have been writing.</p>
              <p className={styles.eyebrow}>Fresh from the community</p>
              <InkHeading>See what people are writing</InkHeading>
            </div>
            <div className={`${styles.wideCol} ${styles.cardsWrap}`} data-reveal="up">
              <div className={styles.cards}>
                {entries.map((entry, i) => (
                  <Link key={entry.id} href={entry.url} className={styles.card} style={{ "--r": `${[-0.8, 0.6, -0.4, 0.7, -0.6, 0.5][i % 6]}deg` } as React.CSSProperties}>
                    <span className={styles.cardMain}>
                      <span className={styles.cardTitle}>{entry.title}</span>
                      <span className={styles.cardExcerpt}>{entry.excerpt}</span>
                    </span>
                    <span className={styles.cardSide}>
                      <span className={styles.miniStamp} aria-hidden="true">
                        {entry.name.trim().charAt(0).toUpperCase() || "I"}
                      </span>
                      <span className={styles.cardFrom}>
                        <span className={styles.cardFromLabel}>From</span>
                        <span className={styles.cardName}>{entry.name}</span>
                        <span className={styles.cardUser}>@{entry.username}</span>
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            </div>
            <div className={styles.col}>
              <Link href="/explore" className={styles.textLink}>
                Read the feed &rarr;
              </Link>
            </div>
          </section>
        )}

        <section className={styles.section} aria-label="Stamps">
          <div className={styles.col}>
            <p className={styles.lead} data-reveal="up">When something you write lands with someone, they tell you with a stamp.</p>
            <p className={styles.eyebrow}>Instead of a counter</p>
            <InkHeading>Postage stamps from readers</InkHeading>
          </div>
          <div className={`${styles.wideCol} ${styles.stampSheet}`}>
            {stamps.filter((s) => s.type !== "first_class").map((s, i) => (
              <figure key={s.type} className={styles.stampItem} data-reveal="stick" style={{ "--d": i, "--r": `${[-5, 3, -2, 4, -4, 2, -3][i % 7]}deg` } as React.CSSProperties}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.url} alt="" width={80} height={96} loading="lazy" draggable={false} />
                <figcaption>
                  <strong>{s.label}</strong>
                  <span>{s.description}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section className={`${styles.section} ${styles.manifesto}`} aria-label="Our mission">
          <div className={styles.col} data-reveal="up">
            <p className={styles.ornament} aria-hidden="true">&middot; &middot; &middot;</p>
            <blockquote className={styles.quote}>
              &ldquo;We believe the internet was at its best when it felt like a place people genuinely lived. Long-form
              writing. Personal pages. The sense that you were getting to know someone.&rdquo;
            </blockquote>
            {pricing && (
              <Link href="/about" className={styles.textLink}>
                Read our mission &rarr;
              </Link>
            )}
          </div>
        </section>

        {pricing && (
          <section id="pricing" className={styles.section} aria-label="Pricing">
            <div className={styles.col}>
              <p className={styles.lead} data-reveal="up">About money, since you should know before you start.</p>
              <p className={styles.eyebrow}>Pricing</p>
              <InkHeading>Choose your ink</InkHeading>
              <p className={styles.body}>
                Writing, reading and connecting on Inkwell are free, with no time limit. Inkwell has no ads and no
                investors: members pay the monthly bills, and get Plus as a thank-you.
              </p>
              {pricing.billsSentence && <p className={styles.bodySmall}>{pricing.billsSentence}</p>}
            </div>

            <div className={`${styles.wideCol} ${styles.inks}`} data-count={pricing.founding ? 3 : 2}>
              <div className={styles.ink} data-reveal="up" style={{ "--d": 0 } as React.CSSProperties}>
                <Bottle color="#3a3f4a" label="FREE" />
                <p className={styles.inkName}>Free</p>
                <p className={styles.inkPrice}>$0</p>
                <p className={styles.inkNote}>Always</p>
                <ul className={styles.inkList}>
                  {FREE_LIST.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <Link href={plans.free.href} className={styles.inkCtaOutline}>
                  {plans.free.label}
                </Link>
              </div>

              <div className={`${styles.ink} ${styles.inkFeatured}`} data-reveal="up" style={{ "--d": 1 } as React.CSSProperties}>
                <Bottle color="#2d4a8a" label="MEMBER" />
                <p className={styles.inkName}>Member</p>
                <p className={styles.inkPrice}>
                  $50<span>/year</span>
                </p>
                <p className={styles.inkNote}>or $5 a month &middot; Supporters pay twice that</p>
                <ul className={styles.inkList}>
                  <li>
                    <span>
                      <strong>Keep Inkwell running.</strong> Your share of the servers, email and storage.
                    </span>
                  </li>
                  {pricing.plusPoints.map((p) => (
                    <li key={p.title}>
                      <span>
                        <strong>{p.title}.</strong> {p.detail}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className={styles.inkExtras}>Members also get Plus: {pricing.plusExtras}</p>
                <Link href={plans.member.href} className={styles.inkCta}>
                  {plans.member.label}
                </Link>
              </div>

              {pricing.founding && (
                <div className={styles.ink} data-reveal="up" style={{ "--d": 2 } as React.CSSProperties}>
                  <Bottle color="#a7772a" label="FOUNDING" />
                  <p className={styles.inkName}>Founding Member</p>
                  <p className={styles.inkPrice}>
                    {pricing.founding.price}
                    <span> once</span>
                  </p>
                  <p className={styles.inkNote}>{pricing.founding.seats}</p>
                  {pricing.founding.note && <p className={`${styles.inkNote} ${styles.inkNoteAccent}`}>{pricing.founding.note}</p>}
                  <ul className={styles.inkList}>
                    {FOUNDING_LIST.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                  {pricing.founding.years && (
                    <p className={styles.inkExtras}>
                      That&rsquo;s about {pricing.founding.years} years of membership, paid once. Every year after that
                      is free.
                    </p>
                  )}
                  {pricing.founding.sold !== null && (
                    <FoundingSeats sold={pricing.founding.sold} cap={pricing.founding.cap} />
                  )}
                  <Link href={plans.founding.href} className={styles.inkCtaOutline}>
                  {plans.founding.label}
                </Link>
                </div>
              )}
            </div>

            <div className={styles.col}>
              <p className={styles.footnote}>
                Inkwell&rsquo;s costs and income are public.{" "}
                <Link href="/transparency">See where the money goes</Link>. Members can also give a one-time gift from
                their billing settings, with nothing to renew.
              </p>
            </div>
          </section>
        )}

        <section className={styles.section} aria-label="Built in the open">
          <div className={styles.col}>
            <p className={styles.eyebrow}>Open by design</p>
            <InkHeading>Built in the open</InkHeading>
          </div>
          <div className={`${styles.wideCol} ${styles.open}`}>
            <div className={styles.openItem} data-reveal="up" style={{ "--d": 0 } as React.CSSProperties}>
              <span className={styles.openNo}>I</span>
              <h3>Connected by default</h3>
              <p>
                Inkwell connects to the fediverse, the network of platforms including Mastodon. Follow writers
                anywhere. Your journal goes where you go.
              </p>
            </div>
            <div className={styles.openItem} data-reveal="up" style={{ "--d": 1 } as React.CSSProperties}>
              <span className={styles.openNo}>II</span>
              <h3>Community roadmap</h3>
              <p>
                Every feature is proposed, discussed, and prioritized by the people who use Inkwell.{" "}
                <Link href="/roadmap">See what&rsquo;s next</Link>.
              </p>
            </div>
            <div className={styles.openItem} data-reveal="up" style={{ "--d": 2 } as React.CSSProperties}>
              <span className={styles.openNo}>III</span>
              <h3>Your data stays yours</h3>
              <p>
                No ads. No tracking. No algorithm. Sustained by our community, not by selling your attention.{" "}
                <Link href="/privacy">Privacy policy</Link>.
              </p>
            </div>
          </div>
          <div className={styles.col}>
            <p className={styles.footnote}>
              Open source (AGPL-3.0) &middot; Built with Elixir and React &middot; Connected via ActivityPub &middot;{" "}
              <a href="https://github.com/stantondev/inkwell" target="_blank" rel="noopener noreferrer">
                View source on GitHub &rarr;
              </a>
            </p>
          </div>
        </section>

        <section className={`${styles.section} ${styles.signoff}`} aria-label="Get started">
          <div className={styles.col}>
            <p className={styles.lead} data-reveal="up">That&rsquo;s the letter. The next page is yours.</p>
            <InkHeading>Ready to write?</InkHeading>
            <p className={styles.body}>Join a community of writers who own their words.</p>
            <Link href={start.href} className={styles.penCta}>
              Pick up the pen
            </Link>
            <div className={styles.signature} data-reveal="up">
              <p>Yours in ink,</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/inkwell-logo.svg" alt="Inkwell" />
            </div>
            <p className={styles.ps} data-reveal="up">
              P.S. You don&rsquo;t have to decide today. <Link href="/explore">Read the feed</Link> first and see who&rsquo;s here.
            </p>
          </div>
        </section>
      </article>

      <ThemeSong styles={styles} lift={signedIn} />
      <Controls motion={motion} onToggle={toggleMotion} wrapRef={wrapRef} lift={signedIn} />
    </div>
  );
}

/** The top of the letter. Drawn three times on the folded sheet (once per
 *  panel, as decoration) and once as real text at the head of the article. */
function Opening({ dateLong, real = false }: { dateLong: string; real?: boolean }) {
  return (
    <div className={styles.opening}>
      <div className={styles.letterhead}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/inkwell-logo.svg" alt={real ? "Inkwell" : ""} />
        <span>{dateLong}</span>
      </div>
      <p className={styles.dear}>Dear writer,</p>
      <p className={styles.handP}>
        There&rsquo;s a quiet corner of the internet where people still write to each other. They keep journals. They
        trade letters. They decorate their pages the way they&rsquo;d decorate a room.
      </p>
      <p className={styles.handP}>This is your invitation.</p>
      <p className={styles.enclosedNote}>The rest is enclosed &darr;</p>
    </div>
  );
}

/** A heading that arrives like a pen stroke, left to right, then is underlined. */
function InkHeading({ children }: { children: React.ReactNode }) {
  return (
    // The wrapper is what's watched: a heading clipped to nothing never counts
    // as "in view", so it can't be the thing that reports its own arrival.
    <div data-reveal="wipe">
      <h2 className={styles.h2}>
        {children}
        <svg className={styles.underline} viewBox="0 0 300 12" preserveAspectRatio="none" aria-hidden="true">
          <path d="M2 8 C 40 2, 80 11, 130 6 S 230 3, 298 7" pathLength={1} />
        </svg>
      </h2>
    </div>
  );
}

/**
 * The Founding seats as a sheet of wax seals: pressed for the ones taken,
 * outlined for the ones open, and the next number written in.
 */
function FoundingSeats({ sold, cap }: { sold: number; cap: number }) {
  const taken = Math.max(0, Math.min(sold, cap));
  const next = taken + 1;
  return (
    <div className={styles.seats}>
      <p className={styles.seatsTitle}>{cap === 50 ? "The fifty seats" : `The ${cap} seats`}</p>
      <div
        className={styles.seatGrid}
        role="img"
        aria-label={`${taken} of ${cap} Founding seats are taken. The next is number ${next}.`}
      >
        {Array.from({ length: cap }, (_, i) => {
          const n = i + 1;
          const kind = n <= taken ? "taken" : n === next ? "next" : "open";
          return (
            <span key={n} className={styles.seat} data-kind={kind} style={{ "--i": i } as React.CSSProperties}>
              {kind === "next" ? n : null}
            </span>
          );
        })}
      </div>
      <p className={styles.seatsKey}>
        <span className={styles.seat} data-kind="taken" /> {taken} taken
        <span className={styles.seat} data-kind="open" /> {cap - taken} open
      </p>
      <p className={styles.seatsNext}>The next seal pressed is No. {next}.</p>
    </div>
  );
}

function Seal() {
  return (
    <svg viewBox="0 0 100 100" className={styles.sealSvg}>
      <path
        d="M50 3c9 0 13 5 21 8s15 3 19 12 0 14 3 22 6 13 1 22-12 9-17 16-7 13-17 14-14-5-22-7-15 1-21-7-3-14-7-21-9-12-6-21 10-10 14-17 4-14 12-18 12-3 20-3z"
        fill="#9c2b2b"
      />
      <circle cx="50" cy="50" r="31" fill="#b23a36" />
      <circle cx="50" cy="50" r="31" fill="none" stroke="#7d1f1f" strokeWidth="1.5" />
      {/* a pen nib */}
      <path d="M50 28l11 22-8 17h-6l-8-17z" fill="#8c2524" />
      <path d="M50 30v24" stroke="#c9564f" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="50" cy="56" r="2.6" fill="#c9564f" />
      <path d="M33 30q9-8 20-7" stroke="#d98a80" strokeWidth="2.4" strokeLinecap="round" fill="none" opacity=".6" />
    </svg>
  );
}

function Postmark({ day, year }: { day: string; year: string }) {
  const id = useId();
  return (
    <svg className={styles.postmark} viewBox="0 0 210 120" fill="none" stroke="currentColor">
      <circle cx="60" cy="60" r="55" strokeWidth="2.2" />
      <circle cx="60" cy="60" r="35" strokeWidth="1.4" />
      <path id={`${id}t`} d="M19 60a41 41 0 0 1 82 0" stroke="none" />
      <path id={`${id}b`} d="M9 60a51 51 0 0 0 102 0" stroke="none" />
      <text fontSize="10.5" letterSpacing="2.4" fill="currentColor" stroke="none" fontWeight="600">
        <textPath href={`#${id}t`} startOffset="50%" textAnchor="middle">
          INKWELL POST
        </textPath>
      </text>
      <text fontSize="9" letterSpacing="2.6" fill="currentColor" stroke="none" fontWeight="600">
        <textPath href={`#${id}b`} startOffset="50%" textAnchor="middle">
          FIRST CLASS
        </textPath>
      </text>
      <text x="60" y="59" textAnchor="middle" fontSize="13.5" fontWeight="700" fill="currentColor" stroke="none">
        {day}
      </text>
      <text x="60" y="73" textAnchor="middle" fontSize="10" fill="currentColor" stroke="none">
        {year}
      </text>
      {[36, 50, 64, 78].map((y) => (
        <path key={y} d={`M118 ${y}c10-7 18 7 28 0s18 7 28 0 18 7 30 0`} strokeWidth="2" strokeLinecap="round" />
      ))}
    </svg>
  );
}

function Bottle({ color, label }: { color: string; label: string }) {
  const id = useId();
  return (
    <svg className={styles.bottle} viewBox="0 0 80 96" aria-hidden="true">
      <defs>
        <clipPath id={`${id}g`}>
          <path d="M14 38q0-12 14-12h24q14 0 14 12v46q0 8-8 8H22q-8 0-8-8z" />
        </clipPath>
      </defs>
      <rect x="27" y="3" width="26" height="13" rx="2.5" fill="#2a2520" />
      <rect x="31" y="16" width="18" height="10" fill="#dfe4ea" />
      <path d="M14 38q0-12 14-12h24q14 0 14 12v46q0 8-8 8H22q-8 0-8-8z" fill="#eef1f4" />
      <g clipPath={`url(#${id}g)`}>
        <rect className={styles.bottleInk} x="14" y="36" width="52" height="56" fill={color} />
      </g>
      <path d="M14 38q0-12 14-12h24q14 0 14 12v46q0 8-8 8H22q-8 0-8-8z" fill="none" stroke="#aab2bc" strokeWidth="1.5" />
      <rect x="22" y="52" width="36" height="24" rx="1.5" fill="#fbf7ee" stroke="#d9cfb8" />
      <text x="40" y="67" textAnchor="middle" fontSize="6.6" letterSpacing="0.8" fontWeight="700" fill="#1d2740">
        {label}
      </text>
      <path d="M20 40q0-7 7-8" stroke="#fff" strokeWidth="2" strokeLinecap="round" fill="none" opacity=".85" />
    </svg>
  );
}

/** How far through the page you are, and the motion switch. */
function Controls({
  motion,
  onToggle,
  wrapRef,
  lift,
}: {
  motion: Motion;
  onToggle: () => void;
  wrapRef: React.RefObject<HTMLElement | null>;
  lift: boolean;
}) {
  const [read, setRead] = useState(0);
  const [opening, setOpening] = useState(true);

  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setRead(max > 0 ? Math.round(clamp01(window.scrollY / max) * 100) : 0);
      const wrap = wrapRef.current;
      if (wrap) setOpening(wrap.getBoundingClientRect().bottom > window.innerHeight * 1.05);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [wrapRef, motion]);

  return (
    <div className={styles.controls} data-lift={lift ? "1" : undefined}>
      {motion === "on" && opening && (
        <a href="#letter" className={styles.skip}>
          Skip to the letter
        </a>
      )}
      <span className={styles.read} aria-label={`${read} percent read`}>
        {read}%
      </span>
      <button type="button" className={styles.motionBtn} onClick={onToggle} aria-pressed={motion === "on"}>
        Motion <b>{motion === "on" ? "on" : "off"}</b>
      </button>
    </div>
  );
}
