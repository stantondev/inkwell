"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { pagePattern, type ProfileBlock, type ProfileHome, type ProfileSticker } from "@/lib/profile-home";
import { LOOK_STICKER_ACCENT, PAGE_LOOKS, SCENE_ANCHOR, canBeHalf, fitsHalf, lookInfo, lookOf, type LookId } from "@/lib/page-looks";
import { reachOf } from "@/app/[username]/sticker-reach";
import { BLOCK_INFO, MAX_STICKERS, addSticker, findBlock, placeOn, updateSticker } from "@/lib/home-edit";
import { historyReducer, initHistory } from "@/lib/home-history";
import { nearest } from "@/lib/sticker-gestures";
import { trackFeature } from "@/lib/usage";
import { cardOf, placedHere, shownAt, useStickerEditing } from "@/app/arrange/sticker-editing";
import { ProfileFrame, type ProfileFrameProps } from "@/app/[username]/profile-frame";
import { ProfileLayout, type Place, type ProfileContext } from "@/app/[username]/profile-layout";
import { dressed } from "@/app/[username]/looks/look-page";
import { lookFontVars } from "@/app/[username]/looks/look-fonts";
import { StickerFace, stickerBoxStyle, stickerClasses, stickerData, stickerLabel, visibleStickers } from "@/app/[username]/sticker-layer";
import { StickerTextGuard } from "@/app/[username]/sticker-text-guard";
import { LOOK_TIME_EVENT, isEveningHere } from "@/app/[username]/looks/look-time";
import { calm, tapFeel } from "./feel";
import { LookSheet } from "./look-sheet";
import { StickerSheet, type Loose } from "./sticker-sheet";
import { newStickerId, useHold } from "./use-hold";
import { useWipe, type Dress } from "./use-wipe";
import s from "./decorate.module.css";

const ORDER: Dress[] = [null, ...PAGE_LOOKS.map((l) => l.id)];
const draftKey = (username: string) => `inkwell-decorate-draft:${username}`;
const HINT_KEY = "inkwell-decorate-hint";

const onPhone = () => window.matchMedia("(max-width: 767px)").matches;
const track = (step: "opened" | "changed" | "saved") => trackFeature("decorate", step, onPhone() ? "phone" : "computer");

type Sheet = "looks" | "stickers" | null;

export function Decorate({
  initialHome,
  ctx,
  frame,
  username,
}: {
  initialHome: ProfileHome;
  /** The page as the writer set it up, without any Look on. */
  ctx: ProfileContext;
  frame: ProfileFrameProps;
  username: string;
}) {
  const [{ home, past, future }, dispatch] = useReducer(historyReducer, initialHome, initHistory);
  const homeRef = useRef(home);
  useEffect(() => {
    homeRef.current = home;
  }, [home]);
  const getHome = useCallback(() => homeRef.current, []);

  const look = lookOf(home);
  // The Look the dressed copy of the page keeps on while it's out of sight.
  const [lastLook, setLastLook] = useState<LookId>(look ?? "train");
  if (look && look !== lastLook) setLastLook(look);

  const [saved, setSaved] = useState(() => JSON.stringify(initialHome));
  const [saving, setSaving] = useState(false);
  const [sheet, setSheet] = useState<Sheet>("looks");
  const [selected, setSelected] = useState<string | null>(null);
  const [cardId, setCardId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; undo?: boolean; see?: boolean; n: number } | null>(null);
  const [draft, setDraft] = useState<ProfileHome | null>(null);
  const [night, setNight] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [giftsFirst, setGiftsFirst] = useState(false);
  const [landed, setLanded] = useState<string | null>(null);
  const dirty = JSON.stringify(home) !== saved;

  const wrap = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const ownPage = useRef<HTMLDivElement>(null);
  const lookPage = useRef<HTMLDivElement>(null);
  const bin = useRef<HTMLDivElement>(null);
  const ghost = useRef<HTMLSpanElement>(null);
  const changed = useRef(false);

  const note = useCallback((text: string, undo?: boolean) => setToast((t) => ({ text, undo, n: (t?.n ?? 0) + 1 })), []);
  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), toast.see ? 9000 : 4200);
    return () => window.clearTimeout(id);
  }, [toast]);

  const commit = useCallback((next: ProfileHome) => {
    dispatch({ type: "commit", next });
    homeRef.current = next;
    if (!changed.current) {
      changed.current = true;
      track("changed");
    }
  }, []);
  const undo = useCallback(() => {
    dispatch({ type: "undo" });
    setSelected(null);
    setCardId(null);
  }, []);
  const redo = useCallback(() => dispatch({ type: "redo" }), []);

  // The writer's own stickers, gifts, and the small steps (turn, resize, front).
  const library = useStickerEditing({ getHome, commit, preview: (h) => dispatch({ type: "preview", home: h }), isPlus: ctx.isPlus, note });

  const pick = useCallback((id: string | null) => {
    setSelected(id);
    if (id) {
      setCardId(null);
      setSheet((m) => (m === "looks" ? null : m));
    }
  }, []);
  const { inHand, takeOut, holding } = useHold({ stage, bin, ghost, getHome, commit, selected, select: pick, enabled: sheet !== "looks", note });

  const { go, step, peek } = useWipe({
    wrap,
    stage,
    ownPage,
    lookPage,
    order: ORDER,
    current: look,
    enabled: sheet === "looks",
    onChange: (to) => {
      const { look: _off, ...rest } = homeRef.current;
      void _off;
      commit(to ? { ...rest, look: to } : rest);
    },
  });

  // The scene changes the time (a tap, dark mode, the clock); the tools follow it.
  useEffect(() => {
    const page = lookPage.current?.querySelector<HTMLElement>(".lk-scene")?.closest<HTMLElement>("[data-look]");
    if (!page) return;
    const follow = () => setNight(page.dataset.time === "night");
    page.addEventListener(LOOK_TIME_EVENT, follow);
    return () => page.removeEventListener(LOOK_TIME_EVENT, follow);
  }, []);

  // ── Coming in ───────────────────────────────────────────────────────────
  useEffect(() => {
    setMounted(true);
    setNight(isEveningHere());
    track("opened");
    if (new URLSearchParams(window.location.search).get("gifts") === "1") {
      setGiftsFirst(true);
      setSheet("stickers");
    }
    try {
      const raw = sessionStorage.getItem(draftKey(username));
      if (raw && raw !== JSON.stringify(initialHome)) setDraft(JSON.parse(raw));
    } catch {
      // no storage: nothing to offer
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Once per browser, the next Look shows itself at the edge of the page
  // (unless something's already been tried).
  const untouched = sheet === "looks" && past.length === 0 && !draft;
  useEffect(() => {
    if (!untouched) return;
    try {
      if (localStorage.getItem(HINT_KEY)) return;
    } catch {
      return;
    }
    const id = window.setTimeout(() => {
      peek();
      try {
        localStorage.setItem(HINT_KEY, "1");
      } catch {
        // fine: it shows again next time
      }
    }, 1400);
    return () => window.clearTimeout(id);
  }, [peek, untouched]);

  // ── Keeping work safe ───────────────────────────────────────────────────
  useEffect(() => {
    if (!mounted || draft) return;
    try {
      if (dirty) sessionStorage.setItem(draftKey(username), JSON.stringify(home));
      else sessionStorage.removeItem(draftKey(username));
    } catch {
      // storage full or blocked: the page still works
    }
  }, [home, dirty, mounted, draft, username]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  async function save() {
    setSaving(true);
    const sent = JSON.stringify(home);
    try {
      const res = await fetch("/api/me/home", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ home, editor: "decorate" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Couldn't save your page. Try again.");
      const clean = data.data as ProfileHome;
      // Changes made while it was saving stay, and still count as unsaved.
      if (JSON.stringify(homeRef.current) === sent) dispatch({ type: "replace", home: clean });
      setSaved(JSON.stringify(clean));
      setSelected(null);
      setCardId(null);
      track("saved");
      tapFeel("success");
      setToast((t) => ({ text: "Saved. This is your page now.", see: true, n: (t?.n ?? 0) + 1 }));
    } catch (err) {
      note(err instanceof Error ? err.message : "Couldn't save your page. Try again.");
    }
    setSaving(false);
  }

  // ── Keys ────────────────────────────────────────────────────────────────
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (document.querySelector("[data-sticker-maker]")) return;
      if (e.key === "Escape") {
        if (selected || cardId) {
          setSelected(null);
          setCardId(null);
        } else setSheet(null);
        return;
      }
      if (sheet === "looks" && !e.metaKey && !e.ctrlKey && !e.altKey && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
        e.preventDefault();
        step(e.key === "ArrowRight" ? 1 : -1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cardId, redo, selected, sheet, step, undo]);

  // ── Putting a sticker down without dragging ─────────────────────────────
  /** Lands on the card nearest the middle of what's on screen. */
  const drop = useCallback(
    (loose: Loose) => {
      const now = homeRef.current;
      if (now.stickers.length >= MAX_STICKERS) {
        note(`A page holds up to ${MAX_STICKERS} stickers. Take one off to add another.`);
        return;
      }
      const area = stage.current?.getBoundingClientRect();
      if (!area) return;
      const mid = { x: area.left + area.width * (0.42 + Math.random() * 0.16), y: area.top + area.height * (0.4 + Math.random() * 0.2) };
      const cards = Array.from(stage.current!.querySelectorAll<HTMLElement>("[data-sticker-host]"))
        .filter((el) => el.offsetParent !== null)
        .map((el) => ({ el, rect: reachOf(el) }));
      const on = nearest(cards, mid);
      if (!on) return;
      const r = on.rect;
      const id = newStickerId();
      const x = Math.min(r.right - 12, Math.max(r.left + 12, mid.x));
      const y = Math.min(r.bottom - 6, Math.max(r.top + 6, mid.y));
      const next = addSticker(now, {
        ...loose,
        id,
        anchor: on.el.dataset.stickerHost!,
        ...placeOn(on.el.getBoundingClientRect(), x, y, on.el.dataset.stickerHost),
        rotate: Math.round(Math.random() * 14 - 7),
        scale: 1,
        ...(window.matchMedia("(max-width: 639px)").matches ? { keep: true } : {}),
      });
      commit(next);
      setSelected(id);
      setLanded(id);
      tapFeel("light");
    },
    [commit, note],
  );

  /** For anyone who'd rather not drag: along the page, card by card. */
  const nextCard = useCallback(
    (id: string) => {
      const st = homeRef.current.stickers.find((x) => x.id === id);
      const cards = Array.from(stage.current?.querySelectorAll<HTMLElement>("[data-sticker-host]") ?? []).filter((el) => el.offsetParent !== null);
      const at = cards.findIndex((el) => el.dataset.stickerHost === st?.anchor);
      const to = cards[(at + 1) % cards.length];
      if (!st || !to) return;
      commit(updateSticker(homeRef.current, id, { anchor: to.dataset.stickerHost!, ...placedHere(to) }));
      to.scrollIntoView({ block: "center", behavior: calm() ? "auto" : "smooth" });
    },
    [commit],
  );
  const nudge = useCallback(
    (id: string, x: number, y: number) => {
      const was = homeRef.current.stickers.find((q) => q.id === id);
      const st = was && { ...was, ...shownAt(id) };
      if (st) commit(updateSticker(homeRef.current, id, { edge: st.edge, x: st.x + x, y: st.y + (st.edge === "free" ? y : y * 2), ...placedHere(cardOf(id)) }));
    },
    [commit],
  );

  // ── The page ────────────────────────────────────────────────────────────
  const shown = useMemo(() => {
    const by = new Map<string, ProfileSticker[]>();
    for (const st of visibleStickers(home.stickers ?? [], ctx.isPlus)) by.set(st.anchor, [...(by.get(st.anchor) ?? []), st]);
    return by;
  }, [home.stickers, ctx.isPlus]);

  const placer =
    (accent: string): Place =>
    (block, drawn) => (
      <Card
        block={block}
        drawn={drawn}
        stickers={shown.get(block.id) ?? []}
        accent={accent}
        picked={cardId === block.id}
        selected={selected}
        held={inHand && !inHand.fresh ? inHand.st.id : null}
        landed={landed}
        still={sheet === "looks"}
        onKey={library.onStickerKeyDown}
        onFocus={pick}
      />
    );

  // One dressed page for all twelve: changing Look changes only the frame
  // around it, so none of what's on it has to be drawn again.
  const wearing = useMemo(() => dressed({ ctx, frame }, PAGE_LOOKS[0].id), [ctx, frame]);
  const lookFrame = useMemo(() => ({ ...wearing.frame, look: lastLook }), [wearing, lastLook]);
  const card = cardId ? findBlock(home, cardId)?.block ?? null : null;
  const st = selected ? home.stickers.find((x) => x.id === selected) ?? null : null;

  function onStageClick(e: React.MouseEvent) {
    if (holding() || (e.target as HTMLElement).closest("[data-sticker-id]")) return;
    // Tapping the scene changes the time of day, as it does for readers.
    const scene = look ? lookPage.current?.querySelector<HTMLElement>(".lk-scene") : null;
    const r = scene?.getBoundingClientRect();
    const onScene = r && e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom - r.height * 0.1;
    if (selected || cardId) {
      setSelected(null);
      setCardId(null);
      if (onScene) return;
    } else if (onScene) {
      changeTime();
      return;
    }
    const id = (e.target as HTMLElement).closest<HTMLElement>("[data-sticker-host]")?.dataset.stickerHost;
    if (id && id !== cardId && look) {
      const b = findBlock(homeRef.current, id)?.block;
      if (b && canBeHalf(b)) setCardId(id);
    }
  }

  function changeTime() {
    lookPage.current?.querySelector<HTMLElement>(".lk-scene")?.click();
  }

  function open(next: Exclude<Sheet, null>) {
    setSelected(null);
    setCardId(null);
    setSheet((m) => (m === next ? null : next));
  }

  const bar = !inHand && (st ? "sticker" : card ? "card" : null);

  return (
    <div className={`decorate-shell ${s.shell} ${lookFontVars}`} data-sheet={sheet ?? "none"} data-holding={inHand ? "" : undefined}>
      <header className={s.top}>
        <Link
          href={ctx.profileHref}
          className={s.back}
          aria-label="Back to my page"
          onClick={(e) => {
            if (dirty && !confirm("Leave without saving your changes?")) e.preventDefault();
          }}
        >
          <Icon d="M15 5l-7 7 7 7" />
        </Link>
        <h1 className={s.title}>Decorate</h1>
        <button type="button" className={s.round} onClick={undo} disabled={past.length === 0} aria-label="Undo" title="Undo (⌘Z)"><Icon d="M9 7L4 12l5 5M4 12h10a6 6 0 0 1 0 12" view="0 1 24 24" /></button>
        <button type="button" className={s.round} onClick={redo} disabled={future.length === 0} aria-label="Redo" title="Redo (⇧⌘Z)"><Icon d="M15 7l5 5-5 5M20 12H10a6 6 0 0 0 0 12" view="0 1 24 24" /></button>
        <button type="button" className={s.save} onClick={save} disabled={!dirty || saving}>{saving ? "Saving…" : dirty ? "Save" : "Saved"}</button>
      </header>

      <div ref={wrap} className={s.wrap}>
        <div ref={stage} className={s.stage} onClick={onStageClick} data-swipe={sheet === "looks" ? "" : undefined}>
          <div ref={ownPage} hidden={look !== null} className={s.page}>
            <ProfileFrame frame={frame} pattern={pagePattern(home)} containerClassName={`px-3 sm:px-4 py-8 ${home.width === "narrow" ? "max-w-2xl" : "max-w-7xl"}`}>
              <ProfileLayout home={home} ctx={ctx} place={placer(ctx.styles.accent)} />
            </ProfileFrame>
          </div>
          <div ref={lookPage} hidden={look === null} className={s.page}>
            <ProfileFrame frame={lookFrame} containerClassName="">
              <ProfileLayout home={home} ctx={wearing.ctx} place={placer(LOOK_STICKER_ACCENT)} />
            </ProfileFrame>
          </div>
        </div>
      </div>

      {draft && (
        <div className={s.draft} role="alert">
          <span>You left some decorating unsaved.</span>
          <button type="button" onClick={() => { commit(draft); setDraft(null); }}>Bring it back</button>
          <button
            type="button"
            onClick={() => {
              setDraft(null);
              try {
                sessionStorage.removeItem(draftKey(username));
              } catch {
                // ignore
              }
            }}
          >
            Let it go
          </button>
        </div>
      )}

      <div className={s.foot}>
        {bar === "sticker" && st && (
          <div className={s.bar} role="toolbar" aria-label={`${stickerLabel(st)} sticker`}>
            <div className={s.keys}>
              <Key label="Left" d="M14 6l-6 6 6 6" onClick={() => nudge(st.id, -3, 0)} />
              <Key label="Up" d="M6 14l6-6 6 6" onClick={() => nudge(st.id, 0, -3)} />
              <Key label="Down" d="M6 10l6 6 6-6" onClick={() => nudge(st.id, 0, 3)} />
              <Key label="Right" d="M10 6l6 6-6 6" onClick={() => nudge(st.id, 3, 0)} />
              <Key label="Turn left" d="M5 9a8 8 0 1 1-1 6M5 4v5h5" onClick={() => library.turn(st.id, -15)} />
              <Key label="Turn right" d="M19 9a8 8 0 1 0 1 6M19 4v5h-5" onClick={() => library.turn(st.id, 15)} />
              <Key label="Smaller" d="M6 12h12" onClick={() => library.grow(st.id, -0.15)} disabled={st.scale <= 0.4} />
              <Key label="Bigger" d="M6 12h12M12 6v12" onClick={() => library.grow(st.id, 0.15)} disabled={st.scale >= 2.5} />
            </div>
            <div className={s.words}>
              <button type="button" onClick={() => nextCard(st.id)}>Next card</button>
              <button type="button" onClick={() => library.toFront(st.id)}>To front</button>
              {st.key === "upload" && <button type="button" aria-pressed={st.outline !== false} onClick={() => library.setOutline(st.id, st.outline === false)}>White edge</button>}
              <button type="button" onClick={() => { library.remove(st.id); setSelected(null); note("Sticker taken off.", true); }}>Take off</button>
              <button type="button" className={s.done} onClick={() => setSelected(null)}>Done</button>
            </div>
            <p className={s.tip}>Drag it anywhere. Two fingers turn it and change its size.</p>
          </div>
        )}
        {bar === "card" && card && (
          <div className={s.bar} role="toolbar" aria-label={BLOCK_INFO[card.type].label}>
            <div className={s.words}>
              <strong>{BLOCK_INFO[card.type].label}</strong>
              <span className={s.seg} role="group" aria-label="Width on phones">
                {(["half", "full"] as const).map((w) => (
                  <button key={w} type="button" aria-pressed={(fitsHalf(card) ? "half" : "full") === w} onClick={() => commit(withPhoneWidth(homeRef.current, card.id, w))}>
                    {w === "half" ? "Half" : "Full width"}
                  </button>
                ))}
              </span>
              <button type="button" className={s.done} onClick={() => setCardId(null)}>Done</button>
            </div>
            <p className={s.tip}>Two half cards in a row sit side by side on phones.</p>
          </div>
        )}
        {!bar && sheet === "looks" && (
          <LookSheet
            current={look}
            night={night}
            own={{ background: ctx.styles.page.background, accent: ctx.styles.accent, foreground: ctx.styles.foreground }}
            onPick={(to) => go(to)}
            onTime={changeTime}
            onEdit={(e) => {
              if (dirty && !confirm("Leave without saving your changes?")) e.preventDefault();
            }}
          />
        )}
        {!bar && sheet === "stickers" && (
          <StickerSheet
            home={home}
            library={library}
            isPlus={ctx.isPlus}
            accent={ctx.styles.accent}
            startWithGifts={giftsFirst}
            onPull={(e, loose) => takeOut(e, loose)}
            onTap={drop}
            note={note}
          />
        )}
        {!bar && (
          <nav className={s.dock} aria-label="Decorate">
            <button type="button" aria-pressed={sheet === "looks"} onClick={() => open("looks")}>
              <Icon d="M4 5h16v14H4zM4 14l5-4 4 3 3-2 4 3" />Looks
            </button>
            <button type="button" aria-pressed={sheet === "stickers"} onClick={() => open("stickers")}>
              <Icon d="M20 13V7a3 3 0 0 0-3-3H7a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h6l7-7h-4a3 3 0 0 0-3 3v4" />Stickers
            </button>
            <Link
              href="/arrange"
              onClick={(e) => {
                if (dirty && !confirm("Leave without saving your changes?")) e.preventDefault();
              }}
            >
              <Icon d="M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z" />Arrange
            </Link>
          </nav>
        )}
        <div ref={bin} className={s.bin} aria-hidden="true">
          <Icon d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10.5 11v5M13.5 11v5" />
        </div>
      </div>

      {toast && (
        <div key={toast.n} className={s.toast} role="status">
          <span>{toast.text}</span>
          {toast.undo && <button type="button" onClick={() => { undo(); setToast(null); }}>Undo</button>}
          {toast.see && <Link href={ctx.profileHref}>See it</Link>}
        </div>
      )}

      {mounted &&
        createPortal(
          <span
            ref={ghost}
            hidden={!inHand}
            aria-hidden="true"
            className={`${s.ghost} ${inHand ? stickerClasses(inHand.st) : ""}`}
            data-look={look ?? undefined}
            data-time={night ? "night" : "day"}
            style={{ width: inHand?.w, height: inHand?.h, "--sticker-accent": look ? LOOK_STICKER_ACCENT : ctx.styles.accent } as CSSProperties}
          >
            {inHand && <StickerFace st={inHand.st} />}
          </span>,
          document.body,
        )}
      <span className="sr-only" aria-live="polite">{look ? `${lookInfo(look).name} is on your page` : "Your own design is on your page"}</span>
    </div>
  );
}

function withPhoneWidth(home: ProfileHome, id: string, phone: "half" | "full"): ProfileHome {
  return {
    ...home,
    sections: home.sections.map((sec) => ({ ...sec, columns: sec.columns.map((c) => ({ ...c, blocks: c.blocks.map((b) => (b.id === id ? { ...b, phone } : b)) })) })),
  };
}

/** One card of the page with its stickers on it, each one something you can pick up. */
function Card({
  block,
  drawn,
  stickers,
  accent,
  picked,
  selected,
  held,
  landed,
  still,
  onKey,
  onFocus,
}: {
  block: ProfileBlock;
  drawn: ReactNode;
  stickers: ProfileSticker[];
  accent: string;
  picked: boolean;
  selected: string | null;
  held: string | null;
  landed: string | null;
  still: boolean;
  onKey: (e: React.KeyboardEvent<HTMLElement>, st: ProfileSticker) => void;
  onFocus: (id: string) => void;
}) {
  return (
    <div className="sticker-host" data-sticker-host={block.id} data-picked={picked || undefined} style={{ "--sticker-accent": accent } as CSSProperties}>
      {/* The page itself is only to look at here: nothing in it can be pressed. */}
      <div inert className={s.drawn}>{drawn}</div>
      {picked && <span className={s.ring} aria-hidden="true" />}
      {stickers.length > 0 && (
        <div className={`sticker-layer ${s.layer}`}>
          {stickers.map((st) => {
            const box = stickerBoxStyle(st);
            if (!box) return null;
            return (
              <button
                key={st.id}
                type="button"
                className={`sticker ${stickerClasses(st)} ${s.sticker}`}
                style={box}
                data-sticker-id={st.id}
                {...stickerData(st)}
                data-on={selected === st.id || undefined}
                data-held={held === st.id || undefined}
                data-landed={landed === st.id || undefined}
                tabIndex={still ? -1 : 0}
                aria-label={`${stickerLabel(st)} sticker. Arrow keys move it, [ and ] turn it, minus and plus resize it, Delete takes it off.`}
                onKeyDown={(e) => onKey(e, st)}
                onFocus={(e) => e.currentTarget.matches(":focus-visible") && onFocus(st.id)}
              >
                <StickerFace st={st} />
              </button>
            );
          })}
        </div>
      )}
      {block.id !== SCENE_ANCHOR && <StickerTextGuard />}
    </div>
  );
}

function Icon({ d, view = "0 0 24 24" }: { d: string; view?: string }) {
  return (
    <svg width="22" height="22" viewBox={view} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

function Key({ label, d, onClick, disabled }: { label: string; d: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled}>
      <Icon d={d} />
    </button>
  );
}
