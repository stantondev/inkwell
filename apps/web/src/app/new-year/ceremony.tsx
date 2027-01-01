"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  EMPTY_DRAFT, INTENTION_MAX, INTENTION_STARTS, MAX_INTENTIONS, NAME_MAX, PARTS, STEPS, TEXT_MAX, WORD_MAX, YEAR_NUMBERS,
  asText, buildEntry, filled, keptPrompt, keptTitle, moonNow, parseDraft, partHeading, sharedParts, sharedPrompt, sharedTitle, written, yourYear,
  type Part, type Step, type YearDraft,
} from "@/lib/new-year";
import { trackFeature } from "@/lib/usage";
import { hand } from "@/app/stamp-album/fonts";
import { ThemeSong } from "@/components/theme-song";
import { DARK, FULL, FULL_AGAIN } from "./night-scene";
import { NightSky, type NightSkyHandle } from "./night-sky";
import { Slips } from "./slips";
import { Seal } from "./seal";
import styles from "./new-year.module.css";

export interface KeptPage { id: string; kept: boolean; year: number; path: string; written_at: string; status: string; privacy: string }

interface Props {
  year: number;
  /** Whether they've asked for their page back on December 31 (null: never said). */
  asked: boolean | null;
  me: { username: string; name: string } | null;
  pages: KeptPage[];
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const longDate = (d: Date) => `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;

/** The API's own words for what went wrong, when it has any. */
async function problem(res: Response, fallback: string): Promise<string> {
  const data = await res.json().catch(() => ({}));
  const first = data?.errors ? Object.values(data.errors as Record<string, string[]>)[0]?.[0] : null;
  return typeof data?.error === "string" ? data.error : first ?? fallback;
}

export function Ceremony({ year, me, pages, asked }: Props) {
  const [step, setStep] = useState<Step>("arrive");
  const [draft, setDraft] = useState<YearDraft>({ ...EMPTY_DRAFT, name: me?.name ?? "" });
  const [burned, setBurned] = useState(false);
  /** How much of the moon the burning slips have taken with them, 0 to 1. */
  const [waned, setWaned] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [keptPath, setKeptPath] = useState<string | null>(null);
  const [remind, setRemind] = useState(true);
  // By the reader's own clock, so it is only known once the page is running.
  const [closed, setClosed] = useState<boolean | null>(null);
  const sky = useRef<NightSkyHandle>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  const key = `inkwell-new-year:${year}:${me?.username ?? "guest"}`;
  const guestKey = `inkwell-new-year:${year}:guest`;

  // What was written here before: this member's, or a page begun before joining.
  useEffect(() => {
    trackFeature("new_year");
    setClosed(new Date().getFullYear() >= year);
    try {
      const back = parseDraft(localStorage.getItem(key)) ?? parseDraft(localStorage.getItem(guestKey));
      if (back) {
        setDraft({ ...back.draft, name: back.draft.name || me?.name || "" });
        moved.current = true;
        // The quiet part isn't somewhere to come back to.
        setStep(back.step === "dark" || back.step === "arrive" ? "intend" : back.step);
      }
    } catch { /* storage can be off */ }
    // Once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!moved.current || step === "kept") return;
    const t = window.setTimeout(() => {
      try {
        if (written(draft)) localStorage.setItem(key, JSON.stringify({ draft, step }));
        else localStorage.removeItem(key);
      } catch { /* storage can be off or full */ }
    }, 250);
    return () => window.clearTimeout(t);
  }, [draft, step, key]);

  const go = useCallback((to: Step) => {
    moved.current = true;
    setError("");
    setBurned(false);
    setWaned(0);
    setStep(to);
  }, []);
  const at = STEPS.indexOf(step);
  const back = () => go(STEPS[Math.max(0, at - 1)]);
  const on = () => go(STEPS[Math.min(STEPS.length - 1, at + 1)]);

  useEffect(() => {
    if (!moved.current) return;
    scroller.current?.scrollTo({ top: 0 });
    sky.current?.scroll(0);
    heading.current?.focus({ preventScroll: true });
  }, [step]);

  // On a phone the keyboard covers half the page. The sky stays as it is; the paper slides up so the
  // line being written is near the top (the moon goes up with it, and is back on the next screen).
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv || !window.matchMedia("(pointer: coarse)").matches) return;
    let timer = 0, tallest = vv.height, width = vv.width;
    const bring = () => {
      if (Math.abs(vv.width - width) > 40) { width = vv.width; tallest = vv.height; }
      tallest = Math.max(tallest, vv.height);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const box = scroller.current, field = document.activeElement, seen = vv.height;
        if (!box) return;
        const open = seen < tallest * 0.8;
        const typing = field instanceof HTMLElement && box.contains(field) && field.matches("textarea, input:not([type=checkbox], [type=radio])");
        // Room below, so the page can stay slid up. (Worked out here: <html data-keyboard> isn't set on every iPhone.)
        box.toggleAttribute("data-typing", open);
        if (!open || !typing) return;
        const at = field.getBoundingClientRect();
        if (at.height > seen * 0.75) return;
        const top = at.top - box.getBoundingClientRect().top;
        if (top > 56 && top < seen * 0.36) return;
        box.scrollTo({ top: box.scrollTop + top - 72, behavior: "smooth" });
      }, 140);
    };
    vv.addEventListener("resize", bring);
    document.addEventListener("focusin", bring);
    return () => {
      window.clearTimeout(timer);
      vv.removeEventListener("resize", bring);
      document.removeEventListener("focusin", bring);
    };
  }, []);

  const change = (patch: Partial<YearDraft>) => { moved.current = true; setDraft((d) => ({ ...d, ...patch })); };

  /* ── The moon ── */

  const wants = draft.intentions.filter((i) => i.trim()).length + (draft.word.trim() ? 1 : 0);
  const mood = useMemo(() => {
    const back = 360 + 180 * [0, 0.42, 0.6, 0.74, 0.86][Math.min(4, wants)];
    const turn =
      step === "arrive" || step === "keep" ? FULL
        : step === "letgo" ? FULL + (DARK - FULL) * waned
          : step === "dark" ? DARK
            : step === "kept" ? FULL_AGAIN : back;
    // The moon only moves or changes size while it's lit. Dark, it stays exactly where it went out.
    const big = step === "arrive" || step === "kept";
    return {
      turn,
      big,
      moonY: big ? (step === "kept" ? 0.2 : 0.25) : 0.105,
      lights: ["intend", "letter", "seal", "kept"].includes(step) ? wants : 0,
      fireworks: step === "kept",
    };
  }, [step, wants, waned]);

  /* ── Keeping it ── */

  const sealing = useRef(false);
  async function seal() {
    if (sealing.current) return;
    sealing.current = true;
    setSaving(true);
    setError("");
    const today = longDate(new Date());
    try {
      const res = await fetch("/api/entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: keptTitle(year),
          ...buildEntry(draft, year, PARTS, { name: draft.name, date: today }),
          privacy: "private",
          writing_prompt: keptPrompt(year),
        }),
      });
      if (!res.ok) {
        setError(await problem(res, "That didn\u2019t save. What you wrote is still here. Please try again."));
        return;
      }
      const slug = (await res.json().catch(() => null))?.data?.slug as string | undefined;
      setKeptPath(slug && me ? `/${me.username}/${slug}` : null);
      // Asked for on the page they just sealed; if this fails they can still tick it in a moment.
      if (!(await saveBringBack(remind))) setRemind(false);
      try { localStorage.removeItem(key); localStorage.removeItem(guestKey); } catch { /* fine */ }
      go("kept");
    } catch {
      setError("We couldn\u2019t reach Inkwell just now. What you wrote is still here. Please try again.");
    } finally {
      sealing.current = false;
      setSaving(false);
    }
  }

  const head = (title: string, text?: React.ReactNode) => (
    <>
      <h1 ref={heading} tabIndex={-1} className={styles.title}>{title}</h1>
      {text && <p className={styles.lead}>{text}</p>}
    </>
  );
  const nav = (label: string, ready = true, action: () => void = on) => (
    <div className={styles.foot}>
      <button type="button" className={ready ? styles.go : styles.skip} onClick={action}>{ready ? label : "Skip this one"}</button>
    </div>
  );

  const already = pages.find((p) => p.kept && p.year === year);
  const lastYears = pages.find((p) => p.kept && p.year === year - 1);
  const shared = pages.find((p) => !p.kept && p.year === year && p.status === "published");

  return (
    <div className={`${styles.shell} ${hand.variable}`} data-new-year data-step={step}>
      <NightSky ref={sky} mood={mood} />
      <div className={styles.veil} aria-hidden="true" />

      <div className={styles.scroll} ref={scroller} onScroll={(e) => sky.current?.scroll(e.currentTarget.scrollTop)}>
        <div className={styles.bar}>
          {at > 0 && step !== "kept" && !(step === "letgo" && burned)
            ? <button type="button" className={styles.barButton} onClick={back}>← Back</button>
            : <span />}
          <div className={styles.barRight}>
            {/* Outside the keyed column, so the music carries on from one screen to the next. */}
            <ThemeSong styles={styles} small={step !== "arrive" && step !== "kept"} />
            <Link href={me ? "/feed" : "/"} className={styles.barButton}>{step === "kept" ? "Done" : "Leave"}</Link>
          </div>
        </div>
        <div className={styles.column} key={step}>
          {step === "arrive" && (already ? (
            <>
              {head(`Your page for ${year} is written.`, "It\u2019s in your journal, and only you can read it unless you\u2019ve changed that. Open it whenever you want reminding.")}
              <div className={styles.foot}>
                <Link className={styles.go} href={already.path}>Read my page</Link>
                <Link className={styles.quiet} href={`/prompts/${sharedPrompt(year)}`}>What others have shared</Link>
                <button type="button" className={styles.quiet} onClick={on}>Go through it again</button>
              </div>
              <BringBack year={year} asked={asked === true} />
            </>
          ) : (
            <>
              {head(
                closed ? `${year - 1} has closed.` : `${year - 1} is closing.`,
                `Take ten quiet minutes. Look back at what the year gave you, let go of what you\u2019re done carrying, and put ${year} on paper, where you can find it again next December.`,
              )}
              <div className={styles.foot}>
                <button type="button" className={styles.go} onClick={on}>Begin</button>
                {lastYears && <Link className={styles.quiet} href={lastYears.path}>First, read what you wrote for {year - 1}</Link>}
              </div>
              <p className={styles.small}>
                {me ? "Skip anything you like. Nobody sees any of it unless you choose to share it at the end." : "You don\u2019t need an account to do this, only to keep the page on Inkwell afterwards."}
              </p>
            </>
          ))}

          {step === "keep" && (
            <>
              {head(`What from ${year - 1} do you want to keep?`, "A person, a day, something you learned, something you got through. Small things count.")}
              <Sheet>
                <Lines label={`What you want to keep from ${year - 1}`} value={draft.keep} max={TEXT_MAX} rows={5} placeholder={"The night we\u2026"} onChange={(keep) => change({ keep })} />
              </Sheet>
              {nav("Next", filled(draft, "keep"))}
            </>
          )}

          {step === "letgo" && (
            <>
              {burned
                ? <h1 ref={heading} tabIndex={-1} className={styles.title}>Let it go.</h1>
                : head("What are you done carrying?", "Write each one on its own slip: a worry, a grudge, a habit, something somebody said about you.")}
              <Slips
                onStart={() => {
                  setBurned(true);
                  scroller.current?.removeAttribute("data-typing");
                  scroller.current?.scrollTo({ top: 0, behavior: "smooth" });
                }}
                onBurn={(el, ms, share) => { setWaned(share); sky.current?.burn(el, ms); }}
                onGone={() => go("dark")}
              />
            </>
          )}

          {step === "dark" && (
            <>
              {head("Now the moon is dark.", "This is the quiet part, between one year and the next. And with the moon out of the way, you can see the stars.")}
              <div className={styles.breath} aria-hidden="true"><i /><span>Breathe in</span><span>and out</span></div>
              <div className={styles.foot}>
                <button type="button" className={styles.go} onClick={on}>I&rsquo;m ready</button>
              </div>
            </>
          )}

          {step === "intend" && (
            <>
              {head(`What do you want from ${year}?`, "Write it as if it\u2019s already true. Each one gives the moon some of its light back.")}
              <Sheet>
                <label className={styles.wordRow}>
                  <span>One word for the year, if you have one</span>
                  <input value={draft.word} maxLength={WORD_MAX} onChange={(e) => change({ word: e.target.value })} placeholder="Steady" autoComplete="off" enterKeyHint="next" />
                </label>
                <Intentions value={draft.intentions} onChange={(intentions) => change({ intentions })} />
              </Sheet>
              <NumberCard year={year} />
              {nav("Next", wants > 0)}
            </>
          )}

          {step === "letter" && (
            <>
              {head("Leave a note for next December.", `You\u2019ll read this when ${year} is closing. What should that person remember about who you are right now? What do you hope they can tell you?`)}
              <Sheet>
                <Lines label="A note to yourself next December" value={draft.letter} max={TEXT_MAX} rows={6} placeholder={"Hello, you\u2026"} onChange={(letter) => change({ letter })} />
              </Sheet>
              {nav("Next", filled(draft, "letter"))}
            </>
          )}

          {step === "seal" && (!written(draft) ? (
            <>
              {head("Your page is still blank.", "That\u2019s all right if letting go was what you came for. If you want something to find next December, write one line.")}
              <div className={styles.foot}>
                <button type="button" className={styles.go} onClick={() => go("intend")}>Write one line</button>
                <Link className={styles.quiet} href={me ? "/feed" : "/"}>I&rsquo;m finished</Link>
              </div>
            </>
          ) : (
            <>
              {head(me ? "Read it through, then seal it." : "Read it through.", me ? "It goes in your journal as a private entry. Only you can read it." : undefined)}
              <Sheet page>
                <PageView draft={draft} year={year} />
                <label className={styles.sign}>
                  <span>Signed</span>
                  <input value={draft.name} maxLength={NAME_MAX} onChange={(e) => change({ name: e.target.value })} placeholder="Your name" autoComplete="off" enterKeyHint="done" />
                </label>
              </Sheet>
              {me ? (
                <>
                  <label className={styles.check}>
                    <input type="checkbox" checked={remind} onChange={(e) => setRemind(e.target.checked)} />
                    <span>Bring it back to me on December 31, {year}, with a notification and an email</span>
                  </label>
                  <Seal busy={saving} onSeal={seal} />
                </>
              ) : (
                <JoinToKeep text={asText(draft, year)} />
              )}
              {error && <p className={styles.error} role="alert">{error}</p>}
            </>
          ))}

          {step === "kept" && (
            <>
              {head("It\u2019s on paper now.", `Your page for ${year} is in your journal, and only you can read it. Open it whenever you want reminding.${remind ? ` We\u2019ll bring it back to you on December 31, ${year}.` : ""}`)}
              <div className={styles.foot}>
                {keptPath && <Link className={styles.go} href={keptPath}>Read my page</Link>}
                <Link className={styles.quiet} href={`/prompts/${sharedPrompt(year)}`}>What others have shared</Link>
              </div>
              {me && <Share draft={draft} year={year} username={me.username} already={shared?.path ?? null} />}
              <p className={styles.wish}>Happy New Year{draft.name.trim() ? `, ${draft.name.trim().split(/\s+/)[0]}` : ""}.</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

async function saveBringBack(value: boolean): Promise<boolean> {
  const res = await fetch("/api/me", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ settings: { year_page_note: value } }),
  }).catch(() => null);
  return !!res?.ok;
}

/** The same choice as on the page they sealed, for changing your mind later. */
function BringBack({ year, asked }: { year: number; asked: boolean }) {
  const [value, setValue] = useState(asked);
  const [failed, setFailed] = useState(false);
  return (
    <div className={styles.bringBack}>
      <label className={styles.check}>
        <input
          type="checkbox"
          checked={value}
          onChange={async (e) => {
            const want = e.target.checked;
            setValue(want);
            const ok = await saveBringBack(want);
            setFailed(!ok);
            if (!ok) setValue(!want);
          }}
        />
        <span>Bring it back to me on December 31, {year}</span>
      </label>
      {failed && <p className={styles.error} role="alert">That didn&rsquo;t save. Please try again.</p>}
    </div>
  );
}

/* ── Paper ─────────────────────────────────────────────────────────────── */

function Sheet({ children, page }: { children: React.ReactNode; page?: boolean }) {
  return <div className={`${styles.sheet} ${page ? styles.sheetPage : ""}`}>{children}</div>;
}

/** A ruled box that grows with what's written in it. */
function Lines({ label, value, max, rows, placeholder, onChange }: { label: string; value: string; max: number; rows: number; placeholder: string; onChange: (v: string) => void }) {
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);
  return <textarea ref={box} className={styles.lines} aria-label={label} value={value} maxLength={max} rows={rows} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />;
}

function Intentions({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  // There is always one empty line to write on, until the page is full.
  const rows = value.length < MAX_INTENTIONS && (value.length === 0 || value[value.length - 1].trim()) ? [...value, ""] : value;
  const list = useRef<HTMLOListElement>(null);
  const focus = (i: number, end = true) => requestAnimationFrame(() => {
    const el = list.current?.querySelectorAll("textarea")[i];
    el?.focus();
    if (el && end) el.setSelectionRange(el.value.length, el.value.length);
  });
  const set = (i: number, text: string) => {
    const next = [...rows];
    next[i] = text.replace(/\n/g, " ");
    while (next.length && !next[next.length - 1].trim() && next.length > 1 && !next[next.length - 2].trim()) next.pop();
    if (next.length && !next[next.length - 1]) next.pop();
    onChange(next);
  };
  return (
    <>
      <ol className={styles.wants} ref={list}>
        {rows.map((text, i) => (
          <li key={i} data-lit={text.trim() ? true : undefined}>
            <Row
              value={text}
              label={`Intention ${i + 1}`}
              placeholder={i === 0 ? "I make time for the people I miss" : "And\u2026"}
              onChange={(v) => set(i, v)}
              onEnter={() => { if (text.trim() && i + 1 < MAX_INTENTIONS) focus(i + 1); }}
              onEmptyBack={() => { if (i > 0) { onChange(value.filter((_, k) => k !== i)); focus(i - 1); } }}
            />
          </li>
        ))}
      </ol>
      {value.every((v) => !v.trim()) && (
        <div className={`${styles.starts} ${styles.startsInk}`} role="group" aria-label="Ways to begin">
          {INTENTION_STARTS.map((s) => <button key={s} type="button" onClick={() => {
            // Focused during the tap itself: iPhones won't open the keyboard a moment later.
            list.current?.querySelector("textarea")?.focus({ preventScroll: true });
            set(0, s);
            focus(0);
          }}>{s.trim()}&hellip;</button>)}
        </div>
      )}
    </>
  );
}

function Row({ value, label, placeholder, onChange, onEnter, onEmptyBack }: { value: string; label: string; placeholder: string; onChange: (v: string) => void; onEnter: () => void; onEmptyBack: () => void }) {
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);
  return (
    <textarea
      ref={box}
      rows={1}
      className={styles.want}
      aria-label={label}
      value={value}
      maxLength={INTENTION_MAX}
      placeholder={placeholder}
      enterKeyHint="next"
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => {
        if (e.nativeEvent.isComposing) return;
        if (e.key === "Enter") { e.preventDefault(); onEnter(); }
        if (e.key === "Backspace" && !value) { e.preventDefault(); onEmptyBack(); }
      }}
    />
  );
}

function PageView({ draft, year }: { draft: YearDraft; year: number }) {
  return (
    <div className={styles.pageView}>
      {PARTS.filter((p) => filled(draft, p)).map((p) => (
        <section key={p}>
          <h2>{partHeading(p, year)}</h2>
          {p === "word" ? <p className={styles.pageWord}>{draft.word.trim()}</p>
            : p === "intentions" ? <ul>{draft.intentions.filter((i) => i.trim()).map((i, k) => <li key={k}>{i.trim()}</li>)}</ul>
              : <p className={styles.pageText}>{draft[p].trim()}</p>}
        </section>
      ))}
    </div>
  );
}

/* ── The number and the moon, for whoever wants them ───────────────────── */

function NumberCard({ year }: { year: number }) {
  const words = YEAR_NUMBERS[year];
  const [month, setMonth] = useState(0);
  const [day, setDay] = useState(0);
  const [moon, setMoon] = useState<string | null>(null);
  useEffect(() => setMoon(moonNow(new Date())), []);
  if (!words) return null;
  const mine = month && day ? yourYear(month, day, year) : null;
  return (
    <details className={styles.number}>
      <summary>Curious what {year} adds up to?</summary>
      <div>
        <p className={styles.sum}>{words.sum}</p>
        <p>{words.text}</p>
        {moon && <p>{moon}</p>}
        <fieldset>
          <legend>Your own number for {year}</legend>
          <p className={styles.numberNote}>Add your birthday to the year. It&rsquo;s worked out right here, and not kept.</p>
          <div className={styles.birthday}>
            <select aria-label="Month you were born" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
              <option value={0}>Month</option>
              {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
            </select>
            <select aria-label="Day you were born" value={day} onChange={(e) => setDay(Number(e.target.value))}>
              <option value={0}>Day</option>
              {Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
            </select>
          </div>
          <div role="status">
            {mine && (
              <div className={styles.mine}>
                <b>{mine.number}</b>
                <div>
                  <strong>{mine.title}</strong>
                  <p>{mine.text} <em>{mine.ask}</em></p>
                  {mine.through && <p className={styles.numberNote}>It passes through {mine.through} on the way down to {mine.number}, which some people like to notice.</p>}
                </div>
              </div>
            )}
            {!!month && !!day && !mine && <p className={styles.numberNote}>There isn&rsquo;t a {MONTHS[month - 1]} {day}.</p>}
          </div>
        </fieldset>
        <p className={styles.numberNote}>Take it or leave it. Your page works either way.</p>
      </div>
    </details>
  );
}

/* ── Signed out ────────────────────────────────────────────────────────── */

function JoinToKeep({ text }: { text: string }) {
  const [copied, setCopied] = useState<"" | "yes" | "no">("");
  return (
    <div className={styles.join}>
      <h2>Keep it somewhere you&rsquo;ll find it.</h2>
      <p>Inkwell is a free journal. Join, and this page is waiting for you to seal, private to you, and brought back to you next December. Until then it stays in this browser.</p>
      <div className={styles.foot}>
        <Link className={styles.go} href="/get-started?for=new-year">Join free and keep it</Link>
        <Link className={styles.quiet} href="/login?next=/new-year">I have an account</Link>
        <button type="button" className={styles.quiet} onClick={() => { navigator.clipboard.writeText(text).then(() => setCopied("yes"), () => setCopied("no")); }}>
          {copied === "yes" ? "Copied" : copied === "no" ? "Couldn\u2019t copy it" : "Just copy the words"}
        </button>
      </div>
    </div>
  );
}

/* ── For an open book ──────────────────────────────────────────────────── */

function Share({ draft, year, username, already }: { draft: YearDraft; year: number; username: string; already: string | null }) {
  const can = PARTS.filter((p) => filled(draft, p));
  // The note to yourself stays out unless it's asked for.
  const [parts, setParts] = useState<Part[]>(can.filter((p) => p !== "letter"));
  const [who, setWho] = useState<"public" | "friends_only">("public");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<"" | "share" | "edit">("");
  const [error, setError] = useState("");
  const [path, setPath] = useState<string | null>(null);

  if (!can.length) return null;
  if (path) {
    return (
      <div className={styles.share}>
        <h2>It&rsquo;s shared.</h2>
        <p>{who === "public" ? "Anyone can read it." : "Your pen pals can read it."} Your own page is still private.</p>
        <div className={styles.foot}><Link className={styles.go} href={path}>See it in your journal</Link></div>
      </div>
    );
  }

  async function send(kind: "share" | "edit") {
    if (busy) return;
    setBusy(kind);
    setError("");
    try {
      const res = await fetch("/api/entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: sharedTitle(draft, year, parts),
          ...buildEntry(draft, year, sharedParts(draft, parts)),
          privacy: who,
          tags: [String(year), "intentions"],
          category: "personal",
          writing_prompt: sharedPrompt(year),
          ...(kind === "edit" ? { status: "draft" } : {}),
        }),
      });
      if (!res.ok) { setError(await problem(res, "That didn\u2019t go through. Please try again.")); return; }
      const entry = (await res.json().catch(() => null))?.data as { id?: string; slug?: string } | undefined;
      if (kind === "edit" && entry?.id) { window.location.href = `/editor?edit=${entry.id}`; return; }
      setPath(entry?.slug ? `/${username}/${entry.slug}` : `/${username}`);
    } catch {
      setError("We couldn\u2019t reach Inkwell just now. Please try again.");
    } finally {
      setBusy("");
    }
  }

  return (
    <div className={styles.share}>
      <h2>Are you an open book?</h2>
      <p>You can let other people read some of it. That makes a separate entry with only what you choose. Your own page stays private.</p>
      {already && <p>You&rsquo;ve <Link href={already}>shared one already</Link>.</p>}
      {!open ? (
        <div className={styles.foot}>
          <button type="button" className={styles.outline} onClick={() => setOpen(true)}>Choose what to share</button>
        </div>
      ) : (
        <>
          <fieldset className={styles.choices}>
            <legend>What goes in</legend>
            {can.map((p) => (
              <label key={p} className={styles.check}>
                <input type="checkbox" checked={parts.includes(p)} onChange={(e) => setParts((all) => (e.target.checked ? [...all, p] : all.filter((x) => x !== p)))} />
                <span>{partHeading(p, year)}</span>
              </label>
            ))}
          </fieldset>
          <fieldset className={styles.choices}>
            <legend>Who can read it</legend>
            <label className={styles.check}><input type="radio" name="who" checked={who === "public"} onChange={() => setWho("public")} /><span>Everyone</span></label>
            <label className={styles.check}><input type="radio" name="who" checked={who === "friends_only"} onChange={() => setWho("friends_only")} /><span>My pen pals</span></label>
          </fieldset>
          <div className={styles.foot}>
            <button type="button" className={styles.go} disabled={!parts.length || !!busy} onClick={() => send("share")}>{busy === "share" ? "Sharing\u2026" : "Share it"}</button>
            <button type="button" className={styles.quiet} disabled={!parts.length || !!busy} onClick={() => send("edit")}>{busy === "edit" ? "Opening\u2026" : "Open it in the editor first"}</button>
          </div>
          {error && <p className={styles.error} role="alert">{error}</p>}
        </>
      )}
    </div>
  );
}
