"use client";

/**
 * The screens of setup, as they appear on the card. Each one is given what it
 * shows and tells the page what changed; saving lives in page.tsx.
 */

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  ABOUT_MAX,
  HOUSE_RULES,
  INTERESTS,
  REASONS,
  STATUS_MAX,
  type FirstPage,
  type Pointer,
} from "@/lib/onboarding";
import { PROFILE_THEMES, PROFILE_FONTS } from "@/lib/profile-themes";
import { PAGE_PATTERNS, type PagePattern } from "@/lib/profile-home";
import { lookInfo, sceneUrl, type LookId } from "@/lib/page-looks";
import { lookFontVars } from "@/app/[username]/looks/look-fonts";
import { isEveningHere } from "@/app/[username]/looks/look-time";
import "@/app/[username]/looks/looks.css";
import { PORTRAIT_STYLE, type AvatarConfig } from "@/lib/avatar-builder-config";
import { buildAlienSvg } from "@/lib/alien-avatar";
import { renderSvgToDataUri } from "@/lib/avatar-render";
import { resizeImage } from "@/lib/image-utils";
import { AvatarWithFrame } from "@/components/avatar-with-frame";
import styles from "./welcome.module.css";

const AvatarBuilder = dynamic(() => import("@/components/avatar-builder").then((m) => m.AvatarBuilder), {
  ssr: false,
  loading: () => <p className={styles.hint}>Opening the drawing table…</p>,
});

/** The heading of a screen. Takes focus when the screen changes, so a screen reader reads it. */
export function Head({ kicker, title, children }: { kicker: string; title: string; children?: React.ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, []);
  return (
    <>
      <p className={styles.kicker}>{kicker}</p>
      <h1 ref={ref} tabIndex={-1} className={styles.title}>{title}</h1>
      {children ? <p className={styles.lede}>{children}</p> : <div style={{ height: "1rem" }} />}
    </>
  );
}

// ---- Name ------------------------------------------------------------------

export const HEARD_FROM_OPTIONS: { id: string; label: string }[] = [
  { id: "friend", label: "A friend" },
  { id: "fediverse", label: "Mastodon / fediverse" },
  { id: "writer", label: "A writer's post here" },
  { id: "switching", label: "Leaving another blog platform" },
  { id: "search", label: "Search" },
  { id: "social", label: "Reddit, Bluesky…" },
  { id: "ai", label: "An AI assistant" },
  { id: "appstore", label: "App Store / Google Play" },
  { id: "other", label: "Something else" },
];

export type HandleState = "checking" | "free" | "taken" | "invalid" | null;

export function NameStep(props: {
  displayName: string;
  onDisplayName: (v: string) => void;
  username: string;
  onUsername: (v: string) => void;
  handleState: HandleState;
  host: string;
  heardFrom: string | null;
  heardFromDetail: string;
  onHeardFrom: (id: string | null, detail: string) => void;
}) {
  const { displayName, username, handleState, host } = props;
  const [detail, setDetail] = useState(props.heardFromDetail);
  return (
    <>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="wl-name">Your name</label>
        <input
          id="wl-name"
          className={styles.input}
          value={displayName}
          onChange={(e) => props.onDisplayName(e.target.value)}
          placeholder="What should people call you?"
          maxLength={100}
          autoComplete="nickname"
          enterKeyHint="next"
        />
      </div>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="wl-handle">Your address</label>
        <div className={styles.handleRow}>
          <span className={styles.at} aria-hidden="true">@</span>
          <input
            id="wl-handle"
            className={styles.input}
            value={username}
            onChange={(e) => props.onUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))}
            placeholder="your_name"
            maxLength={30}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            aria-describedby="wl-handle-note"
          />
          <span key={handleState ?? "none"} className={styles.handleState} role="status">
            {handleState === "checking" ? <span>checking…</span>
              : handleState === "free" ? <span className={styles.ok}>it&rsquo;s yours</span>
              : handleState === "taken" ? <span className={styles.bad}>taken</span>
              : handleState === "invalid" ? <span className={styles.bad}>3 to 30</span>
              : null}
          </span>
        </div>
        <p id="wl-handle-note" className={styles.address}>
          {host}/<b>{username || "your_name"}</b>
        </p>
        <p className={styles.hint}>Letters, numbers and underscores. This is where your page will live.</p>
      </div>
      <div className={styles.field} style={{ marginBottom: 0 }}>
        <label className={styles.label} htmlFor="wl-heard">
          How did you find us? <span className={styles.optional}>(optional)</span>
        </label>
        <select
          id="wl-heard"
          className={styles.select}
          value={props.heardFrom ?? ""}
          onChange={(e) => props.onHeardFrom(e.target.value || null, detail)}
        >
          <option value="">Choose…</option>
          {HEARD_FROM_OPTIONS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
        </select>
        {props.heardFrom === "other" && (
          <input
            className={styles.input}
            style={{ marginTop: "0.375rem" }}
            value={detail}
            onChange={(e) => setDetail(e.target.value)}
            onBlur={() => props.onHeardFrom("other", detail)}
            placeholder="Where? (a podcast, a newsletter, a person…)"
            maxLength={200}
            aria-label="Where did you find us?"
          />
        )}
      </div>
    </>
  );
}

// ---- Interests -------------------------------------------------------------

export function InterestsStep(props: {
  reasons: string[];
  interests: string[];
  onReason: (id: string) => void;
  onInterest: (id: string) => void;
}) {
  return (
    <>
      <div className={styles.chipGroup} role="group" aria-labelledby="wl-here">
        <p id="wl-here" className={styles.chipHead}>I&rsquo;m here to…</p>
        <div className={styles.chips}>
          {REASONS.map((r) => {
            const on = props.reasons.includes(r.id);
            return (
              <button key={r.id} type="button" aria-pressed={on} className={on ? styles.chipOn : styles.chip}
                onClick={() => props.onReason(r.id)}>
                {r.label}
              </button>
            );
          })}
        </div>
      </div>
      <div className={styles.chipGroup} role="group" aria-labelledby="wl-into">
        <p id="wl-into" className={styles.chipHead}>…and I&rsquo;m into</p>
        <div className={styles.chips}>
          {INTERESTS.map((i) => {
            const on = props.interests.includes(i.id);
            return (
              <button key={i.id} type="button" aria-pressed={on} className={on ? styles.chipOn : styles.chip}
                onClick={() => props.onInterest(i.id)}>
                {i.label}
              </button>
            );
          })}
        </div>
      </div>
      <p className={styles.hint}>
        We use these to suggest writers and a first thing to write. People who picked the same things may be suggested to each other.
      </p>
    </>
  );
}

// ---- Picture and a line ----------------------------------------------------

export function rollAlien(): AvatarConfig {
  const options: Record<string, string> = {};
  for (const cat of PORTRAIT_STYLE.categories) {
    const choices = cat.options.filter((o) => !o.plusOnly);
    options[cat.id] = choices[Math.floor(Math.random() * choices.length)].value;
  }
  return { style: PORTRAIT_STYLE.id, options };
}

export async function renderAlien(config: AvatarConfig): Promise<string> {
  return renderSvgToDataUri(buildAlienSvg(config.style, config.options), 400, 0.9);
}

export function FaceStep(props: {
  name: string;
  avatarUrl: string | null;
  avatarConfig: AvatarConfig | null;
  onAvatar: (dataUri: string | null, config: AvatarConfig | null) => void;
  about: string;
  aboutSuggestion: string;
  onAbout: (v: string) => void;
  pronouns: string;
  onPronouns: (v: string) => void;
}) {
  const [rolls, setRolls] = useState(0);
  const [tuning, setTuning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function roll() {
    setBusy(true);
    setNote("");
    try {
      const config = rollAlien();
      props.onAvatar(await renderAlien(config), config);
      setRolls((n) => n + 1);
    } catch {
      setNote("That one didn't draw. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (fileRef.current) fileRef.current.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setNote("That file isn't a picture.");
      return;
    }
    setBusy(true);
    setNote("");
    try {
      props.onAvatar(await resizeImage(file, 400, 0.85), null);
      setTuning(false);
    } catch {
      setNote("We couldn't read that picture. Try another.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className={styles.faceRow}>
        <div key={rolls} className={`${styles.portrait} ${rolls ? styles.portraitRoll : ""}`}>
          <AvatarWithFrame url={props.avatarUrl} name={props.name || "?"} size={104} />
        </div>
        <div className={styles.faceButtons}>
          <button type="button" className={styles.smallPrimary} onClick={roll} disabled={busy}>
            {rolls || props.avatarConfig ? "Roll another" : "Roll an alien"}
          </button>
          <button type="button" className={styles.small} onClick={() => fileRef.current?.click()} disabled={busy}>
            Use a photo
          </button>
          <button type="button" className={styles.linkish} onClick={() => setTuning((t) => !t)} aria-expanded={tuning}>
            {tuning ? "Close the drawing table" : "Draw it feature by feature"}
          </button>
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/gif,image/webp" onChange={pick} hidden />
        </div>
      </div>
      {note && <p className={styles.hint} role="alert">{note}</p>}
      {tuning && (
        <div className={styles.builder}>
          <AvatarBuilder
            compact
            initialConfig={props.avatarConfig}
            photoUrl={null}
            displayName={props.name || "?"}
            onSave={async (config, rendered) => props.onAvatar(rendered, config)}
          />
        </div>
      )}
      <div className={styles.field}>
        <label className={styles.label} htmlFor="wl-about">
          A line about you <span className={styles.optional}>(optional)</span>
        </label>
        <input
          id="wl-about"
          className={styles.input}
          value={props.about}
          onChange={(e) => props.onAbout(e.target.value.slice(0, ABOUT_MAX))}
          placeholder={props.aboutSuggestion || "Reader, night owl, keeper of too many notebooks."}
          maxLength={ABOUT_MAX}
        />
        {!props.about && props.aboutSuggestion && (
          <button type="button" className={styles.linkish} style={{ alignSelf: "flex-start" }} onClick={() => props.onAbout(props.aboutSuggestion)}>
            Use &ldquo;{props.aboutSuggestion}&rdquo;
          </button>
        )}
      </div>
      <div className={styles.field} style={{ marginBottom: 0 }}>
        <label className={styles.label} htmlFor="wl-pronouns">
          Pronouns <span className={styles.optional}>(optional)</span>
        </label>
        <input
          id="wl-pronouns"
          className={styles.input}
          value={props.pronouns}
          onChange={(e) => props.onPronouns(e.target.value)}
          placeholder="she/her, they/them, he/him…"
          maxLength={40}
        />
      </div>
    </>
  );
}

// ---- Theme -----------------------------------------------------------------

const PLAIN = {
  bg: "#fafaf9",
  surface: "#ffffff",
  fg: "#1c1917",
  muted: "#78716c",
  border: "#e7e5e4",
  accent: "#2d4a8a",
};

function themeLook(themeId: string) {
  const theme = PROFILE_THEMES.find((t) => t.id === themeId);
  const v = theme?.vars ?? {};
  const font = PROFILE_FONTS.find((f) => f.id === theme?.defaultFont)?.family;
  return {
    bg: v["--profile-bg"] ?? PLAIN.bg,
    surface: v["--profile-surface"] ?? PLAIN.surface,
    fg: v["--profile-foreground"] ?? PLAIN.fg,
    muted: v["--profile-muted"] ?? PLAIN.muted,
    border: v["--profile-border"] ?? PLAIN.border,
    accent: v["--profile-accent"] ?? PLAIN.accent,
    font: font ?? "inherit",
    radius: theme?.borderStyle === "sharp" ? "0" : "0.625rem",
  };
}

/** A small picture of their page as it will look: their name, picture, colours and wallpaper. */
export function PagePreview(props: {
  host: string;
  username: string;
  name: string;
  avatarUrl: string | null;
  status: string;
  about: string;
  wearing: LookId | null;
  themeId: string;
  pattern: PagePattern;
}) {
  const look = themeLook(props.themeId);
  // Day or evening, by the same rule as the page itself.
  const [night, setNight] = useState(false);
  useEffect(() => setNight(isEveningHere()), []);
  const time = night ? "night" : "day";
  const bar = (
    <div className={styles.browserBar}>
      <i /><i /><i />
      <span className={styles.browserUrl}>{props.host}/{props.username || "you"}</span>
    </div>
  );
  const face = (
    <div className={styles.miniFace}>
      {props.avatarUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={props.avatarUrl} alt="" />
      )}
    </div>
  );
  const name = props.name || props.username || "Your name";
  const line = props.status || props.about || "Your away message goes here";

  if (props.wearing) {
    // looks.css sets this Look's colours and type from `data-look`, as on the page.
    return (
      <div className={styles.browser} aria-hidden="true">
        {bar}
        <div className={`${styles.miniLook} ${lookFontVars}`} data-look={props.wearing} data-time={time}>
          <div key={props.wearing} className={styles.miniScene} style={{ backgroundImage: `url("${sceneUrl(props.wearing, time)}")` }} />
          <div className={styles.miniLookCard}>
            {face}
            <div style={{ minWidth: 0 }}>
              <p className={styles.miniLookName}>{name}</p>
              <p className={styles.miniStatus}>{line}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.browser} aria-hidden="true">
      {bar}
      <div className={styles.mini} data-pattern={props.pattern} style={{ background: look.bg, color: look.fg, fontFamily: look.font }}>
        <div className={styles.miniCard} style={{ background: look.surface, borderColor: look.border, borderRadius: look.radius }}>
          {face}
          <div style={{ minWidth: 0 }}>
            <p className={styles.miniName}>{name}</p>
            <p className={styles.miniStatus} style={{ color: look.muted }}>{line}</p>
          </div>
        </div>
        <div className={styles.miniEntry} style={{ background: look.surface, borderColor: look.border, borderRadius: look.radius }}>
          <b style={{ color: look.accent }}>Your first page</b>
          <i /><i />
        </div>
      </div>
    </div>
  );
}

export function WallsStep(props: {
  preview: React.ReactNode;
  /** The Looks, the ones that suit them first. */
  looks: LookId[];
  wearing: LookId | null;
  onWear: (id: LookId | null) => void;
  /** Whether they set up their own colours earlier, so that side opens first. */
  ownFirst: boolean;
  themeId: string;
  onTheme: (id: string) => void;
  pattern: PagePattern;
  onPattern: (p: PagePattern) => void;
  status: string;
  onStatus: (v: string) => void;
}) {
  const { wearing, onWear } = props;
  // A page wears a Look or its own colours, so each side shows only what works.
  const [own, setOwn] = useState(!wearing && props.ownFirst);
  const lastLook = useRef<LookId | null>(wearing);
  // The one that's on stays in the middle, so there are always more to see on either side.
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = strip.current;
    const on = el?.querySelector<HTMLElement>('[aria-checked="true"]');
    if (!el || !on) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2, behavior: calm ? "auto" : "smooth" });
  }, [wearing, own]);
  function side(toOwn: boolean) {
    if (toOwn === own) return;
    setOwn(toOwn);
    if (toOwn) {
      lastLook.current = wearing;
      onWear(null);
    } else if (lastLook.current) onWear(lastLook.current);
  }

  return (
    <>
      {props.preview}
      <div className={styles.sides} role="radiogroup" aria-label="How to decorate it">
        <button type="button" role="radio" aria-checked={!own} onClick={() => side(false)}>Put on a Look</button>
        <button type="button" role="radio" aria-checked={own} onClick={() => side(true)}>Pick my own colors</button>
      </div>
      {!own ? (
        <>
          <div ref={strip} className={styles.looks} role="radiogroup" aria-label="Look">
            {props.looks.map((id) => {
              const info = lookInfo(id);
              return (
                <button key={id} type="button" role="radio" aria-checked={wearing === id} className={styles.look} onClick={() => onWear(id)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={sceneUrl(id, "day")} alt="" loading="lazy" width={936} height={720} />
                  <span>{info.name}</span>
                </button>
              );
            })}
          </div>
          <p className={styles.lookNote} aria-live="polite">
            {wearing ? lookInfo(wearing).blurb : "Tap one to try it on. Scroll sideways for all twelve."}
          </p>
        </>
      ) : (
        <>
          <div className={styles.swatches} role="radiogroup" aria-label="Theme">
            {PROFILE_THEMES.map((t) => {
              const on = props.themeId === t.id;
              return (
                <button key={t.id} type="button" role="radio" aria-checked={on} title={t.description}
                  className={on ? styles.swatchOn : styles.swatch} onClick={() => props.onTheme(t.id)}>
                  <span style={{ background: t.preview }} />
                  <span>{t.name}</span>
                </button>
              );
            })}
          </div>
          <p className={styles.chipHead}>Wallpaper</p>
          <div className={styles.patterns} role="radiogroup" aria-label="Wallpaper">
            {PAGE_PATTERNS.map((p) => {
              const on = props.pattern === p.id;
              return (
                <button key={p.id} type="button" role="radio" aria-checked={on}
                  className={on ? styles.patternOn : styles.pattern} onClick={() => props.onPattern(p.id)}>
                  {p.label}
                </button>
              );
            })}
          </div>
        </>
      )}
      <div className={styles.field} style={{ marginBottom: 0 }}>
        <label className={styles.label} htmlFor="wl-status">
          Away message <span className={styles.optional}>(optional)</span>
        </label>
        <input
          id="wl-status"
          className={styles.input}
          value={props.status}
          onChange={(e) => props.onStatus(e.target.value.slice(0, STATUS_MAX))}
          placeholder="brb, making tea"
          maxLength={STATUS_MAX}
        />
        <p className={styles.hint}>A line under your name that you can change whenever you like.</p>
      </div>
    </>
  );
}

// ---- Rules -----------------------------------------------------------------

export function RulesStep() {
  return (
    <>
      <ol className={styles.rules}>
        {HOUSE_RULES.map((r) => (
          <li key={r.title}>
            <b>{r.title}</b>
            {r.text}
          </li>
        ))}
      </ol>
      <p className={styles.hint}>
        That&rsquo;s the short version. The{" "}
        <a href="/guidelines" target="_blank" rel="noopener noreferrer">full Community Guidelines</a>{" "}
        say the same things at more length, and agreeing here means agreeing to those.
      </p>
    </>
  );
}

// ---- First page ------------------------------------------------------------

export interface Posted {
  kind: "published" | "private" | "draft";
  path: string | null;
}

export function PageStep(props: {
  prompt: FirstPage;
  title: string;
  onTitle: (v: string) => void;
  text: string;
  onText: (v: string) => void;
  privacy: "public" | "private";
  onPrivacy: (p: "public" | "private") => void;
  posted: Posted | null;
}) {
  const area = useRef<HTMLTextAreaElement>(null);

  function start(line: string) {
    const next = props.text.trim() ? `${props.text.replace(/\s+$/, "")}\n\n${line}` : line;
    props.onText(next);
    requestAnimationFrame(() => {
      const el = area.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(next.length, next.length);
      el.scrollTop = el.scrollHeight;
    });
  }

  if (props.posted) {
    return (
      <div className={styles.done} role="status">
        <span aria-hidden="true">✦</span>
        <div>
          <b>
            {props.posted.kind === "published" ? "Your first page is out."
              : props.posted.kind === "private" ? "Your first page is written."
              : "Saved as a draft."}
          </b>
          {props.posted.kind === "published"
            ? "It's on your page now, and people here will see that someone new has arrived."
            : props.posted.kind === "private"
              ? "Only you can read it. It's in your journal whenever you want it."
              : "It's waiting in your drafts. Nobody can see it until you publish."}
        </div>
      </div>
    );
  }

  return (
    <>
      <div className={styles.page}>
        <input
          className={styles.pageTitle}
          value={props.title}
          onChange={(e) => props.onTitle(e.target.value)}
          maxLength={200}
          aria-label="Title"
        />
        <textarea
          ref={area}
          className={styles.pageText}
          value={props.text}
          onChange={(e) => props.onText(e.target.value)}
          placeholder={props.prompt.prompt}
          aria-label={props.prompt.prompt}
          maxLength={6000}
        />
      </div>
      <div className={styles.starters}>
        {props.prompt.starters.map((s) => (
          <button key={s} type="button" className={styles.starter} onClick={() => start(s)}>
            {s.trim()}…
          </button>
        ))}
      </div>
      <p className={styles.chipHead}>Who can read it</p>
      <div className={styles.who} role="radiogroup" aria-label="Who can read it">
        {([["public", "Everyone"], ["private", "Only me"]] as const).map(([id, label]) => (
          <button key={id} type="button" role="radio" aria-checked={props.privacy === id}
            className={props.privacy === id ? styles.chipOn : styles.chip} onClick={() => props.onPrivacy(id)}>
            {label}
          </button>
        ))}
      </div>
      <p className={styles.hint}>
        You can edit or delete it later, and write longer ones in the full editor.
      </p>
    </>
  );
}

// ---- People ----------------------------------------------------------------

export interface Writer {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  avatar_frame: string | null;
  avatar_animation?: string | null;
  subscription_tier: string;
  entry_count: number;
  brought_you?: boolean;
  new_here?: boolean;
  shared?: { id: string; label: string; how: "writes" | "picked" }[];
}

function whyLine(w: Writer): string {
  const shared = w.shared ?? [];
  if (shared.length) {
    const writes = shared.filter((s) => s.how === "writes").map((s) => s.label.toLowerCase());
    const picked = shared.filter((s) => s.how === "picked").map((s) => s.label.toLowerCase());
    if (writes.length) return `Writes about ${writes.join(", ")}`;
    return `Also into ${picked.join(", ")}`;
  }
  return w.bio?.trim() || (w.entry_count > 0 ? `${w.entry_count} ${w.entry_count === 1 ? "entry" : "entries"}` : "New here too");
}

export function PeopleStep(props: {
  writers: Writer[] | null;
  followed: Set<string>;
  busy: Set<string>;
  onFollow: (w: Writer) => void;
  followNote: { code: string; message: string } | null;
  /** New accounts need a line about themselves before asking to follow. */
  aboutSuggestion: string;
  onAbout: (line: string) => Promise<void>;
  exchange: "hidden" | "offer" | "asking" | "waiting" | "introduced";
  onExchange: () => void;
  inviteUrl: string | null;
}) {
  const [copied, setCopied] = useState(false);
  const [line, setLine] = useState(props.aboutSuggestion);
  const [savingLine, setSavingLine] = useState(false);
  return (
    <>
      {props.followNote && props.followNote.code === "bio_required" ? (
        <form
          className={styles.aside}
          role="alert"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!line.trim() || savingLine) return;
            setSavingLine(true);
            await props.onAbout(line);
            setSavingLine(false);
          }}
        >
          <h3>First, a line about you</h3>
          <p>People like to see who&rsquo;s asking before they say yes. It goes on your page, and you can change it later.</p>
          <div className={styles.lineRow}>
            <input
              className={styles.input}
              style={{ font: "inherit", fontSize: "1rem" }}
              value={line}
              onChange={(e) => setLine(e.target.value.slice(0, ABOUT_MAX))}
              placeholder="Reader, night owl, keeper of too many notebooks."
              aria-label="A line about you"
              maxLength={ABOUT_MAX}
              autoFocus
            />
            <button type="submit" className={styles.smallPrimary} disabled={!line.trim() || savingLine}>
              {savingLine ? "Saving…" : "Save and follow"}
            </button>
          </div>
        </form>
      ) : props.followNote ? (
        <p className={styles.error} role="alert">{props.followNote.message}</p>
      ) : null}
      {props.writers === null ? (
        <p className={styles.hint}>Looking down the street…</p>
      ) : props.writers.length === 0 ? (
        <p className={styles.hint}>Nobody to suggest just yet. Explore has everyone&rsquo;s public writing.</p>
      ) : (
        <div className={styles.people}>
          {props.writers.map((w) => {
            const followed = props.followed.has(w.id);
            return (
              <div key={w.id} className={w.brought_you ? styles.personFirst : styles.person}>
                <AvatarWithFrame
                  url={w.avatar_url}
                  name={w.display_name ?? w.username}
                  size={44}
                  frame={w.avatar_frame}
                  animation={w.avatar_animation}
                  subscriptionTier={w.subscription_tier}
                />
                <div className={styles.personText}>
                  <p className={styles.personName}>{w.display_name ?? w.username}</p>
                  <p className={styles.personWhy}>
                    {w.brought_you ? <span className={styles.tag}>You came here reading them</span>
                      : w.new_here ? <span className={styles.tag}>New here too</span> : null}
                    {whyLine(w)}
                  </p>
                </div>
                <button
                  type="button"
                  className={followed ? styles.following : styles.follow}
                  onClick={() => props.onFollow(w)}
                  disabled={followed || props.busy.has(w.id)}
                  aria-label={followed ? `Following ${w.display_name ?? w.username}` : `Follow ${w.display_name ?? w.username}`}
                >
                  {props.busy.has(w.id) ? "…" : followed ? "Following ✓" : "Follow"}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {props.exchange !== "hidden" && (
        <div className={styles.aside}>
          <h3>Would you like a pen pal?</h3>
          {props.exchange === "introduced" ? (
            <p style={{ marginBottom: 0 }}>You&rsquo;ve been introduced to someone. A letter of introduction is waiting in your Letters.</p>
          ) : props.exchange === "waiting" ? (
            <p style={{ marginBottom: 0 }}>You&rsquo;re on the list. When the next person asks, Inkwell will introduce the two of you.</p>
          ) : (
            <>
              <p>Inkwell can introduce you to one other person who asked too. Just the two of you, by letter.</p>
              <button type="button" className={styles.small} onClick={props.onExchange} disabled={props.exchange === "asking"}>
                {props.exchange === "asking" ? "Asking…" : "Introduce me to someone"}
              </button>
            </>
          )}
        </div>
      )}

      {props.inviteUrl && (
        <div className={styles.aside}>
          <h3>Know someone who&rsquo;d like it here?</h3>
          <p>This link is yours. Anyone who joins with it arrives already knowing you.</p>
          <div className={styles.copyRow}>
            <input className={styles.input} readOnly value={props.inviteUrl} aria-label="Your invite link" onFocus={(e) => e.target.select()} />
            <button
              type="button"
              className={styles.small}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(props.inviteUrl!);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2200);
                } catch { /* the field is selectable */ }
              }}
            >
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

// ---- Home ------------------------------------------------------------------

export function HomeStep(props: { pointers: Pointer[] }) {
  return (
    <>
      <p className={styles.chipHead}>A few things to try first</p>
      <div className={styles.tries}>
        {props.pointers.map((p) => (
          <a key={p.id} href={p.href} className={styles.try}>
            <b>{p.title}</b>
            <span>{p.text}</span>
          </a>
        ))}
      </div>
    </>
  );
}
