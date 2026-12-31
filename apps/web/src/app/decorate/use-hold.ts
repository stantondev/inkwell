"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { ProfileHome, ProfileSticker } from "@/lib/profile-home";
import { reachOf } from "@/app/[username]/sticker-reach";
import { MAX_STICKERS, addSticker, placeOn, removeSticker, updateSticker } from "@/lib/home-edit";
import { carry, edgeScroll, nearest, settleAngle, type Held, type Point } from "@/lib/sticker-gestures";
import { stickerSize } from "@/app/[username]/sticker-layer";
import { tapFeel } from "./feel";

/** What's in the hand: a sticker from the page, or a new one on its way to it. */
export interface InHand {
  st: ProfileSticker;
  fresh: boolean;
  /** Its size on screen at `st.scale`, before any pinching. */
  w: number;
  h: number;
}

export const newStickerId = () => `k-${Math.random().toString(36).slice(2, 10)}`;

/**
 * Carrying stickers. One finger moves the one it's on; two anywhere on the
 * page pinch and twist the one that's picked, so a small sticker needn't fit
 * under two fingertips. While it's held only a copy moves (drawn at the ghost
 * element), the page is untouched, and letting go is one change to undo.
 */
export function useHold({
  stage,
  bin,
  ghost,
  getHome,
  commit,
  selected,
  select,
  enabled,
  note,
}: {
  stage: React.RefObject<HTMLElement | null>;
  bin: React.RefObject<HTMLElement | null>;
  ghost: React.RefObject<HTMLElement | null>;
  getHome: () => ProfileHome;
  commit: (next: ProfileHome) => void;
  selected: string | null;
  select: (id: string | null) => void;
  /** Stickers can be picked up (not while swiping through Looks). */
  enabled: boolean;
  note: (text: string, undo?: boolean) => void;
}) {
  const [inHand, setInHand] = useState<InHand | null>(null);
  const live = useRef({ getHome, commit, selected, select, enabled, note });
  useEffect(() => {
    live.current = { getHome, commit, selected, select, enabled, note };
  });

  const session = useRef<{
    hand: InHand;
    fingers: Map<number, Point>;
    from: Point[];
    base: Held;
    at: Held;
    moved: boolean;
    overBin: boolean;
    straight: boolean;
    host: HTMLElement | null;
    /** Holding it near an edge may scroll the page (not on the way out of the drawer). */
    canScroll: boolean;
    since: number;
  } | null>(null);
  const raf = useRef(0);

  const hosts = useCallback(
    () =>
      Array.from(stage.current?.querySelectorAll<HTMLElement>("[data-sticker-host]") ?? [])
        .filter((el) => el.offsetParent !== null)
        .map((el) => ({ el, rect: reachOf(el) })),
    [stage],
  );

  /** The card under a point, or the closest one. The innermost wins. */
  const hostNear = useCallback((p: Point) => nearest(hosts(), p)?.el ?? null, [hosts]);

  /** Draw the copy where it's held. */
  const paint = useCallback(() => {
    const c = session.current;
    const el = ghost.current;
    if (!c || !el) return;
    // A sticker is never wider than 45% of its card, so the copy isn't either.
    const room = c.host ? (c.host.getBoundingClientRect().width * 0.45) / c.hand.w : Infinity;
    const size = Math.min(c.at.scale / c.hand.st.scale, room);
    el.style.transform = `translate3d(${c.at.x}px, ${c.at.y}px, 0) translate(-50%, -50%) rotate(${settleAngle(c.at.rotate).toFixed(1)}deg) scale(${(size * (c.overBin ? 0.55 : 1.06)).toFixed(3)})`;
    el.style.opacity = c.overBin ? "0.75" : "1";
  }, [ghost]);

  const follow = useCallback(() => {
    const c = session.current;
    if (!c) return;
    const now = [...c.fingers.values()].slice(0, 2);
    if (now.length === 0) return;
    c.at = carry(c.base, c.from, now);
    c.host = hostNear(c.at) ?? c.host;
    const straight = settleAngle(c.at.rotate) !== c.at.rotate;
    if (straight && !c.straight && now.length > 1) tapFeel("light");
    c.straight = straight;
    const b = bin.current?.getBoundingClientRect();
    const over = !!b && b.width > 0 && Math.hypot(c.at.x - (b.left + b.width / 2), c.at.y - (b.top + b.height / 2)) < Math.max(52, b.width * 0.8);
    if (over !== c.overBin) {
      c.overBin = over;
      if (bin.current) bin.current.dataset.over = over ? "1" : "";
      if (over) tapFeel("medium");
    }
    paint();
  }, [bin, hostNear, paint]);

  const scroll = useCallback(() => {
    raf.current = 0;
    const c = session.current;
    const el = stage.current;
    if (!c || !el) return;
    const r = el.getBoundingClientRect();
    const by = c.overBin ? 0 : edgeScroll(c.at.y, r.top, r.bottom);
    // Picked up beside the edge, it waits a moment before the page moves; out
    // of the drawer, it has to have reached the page first.
    if (!c.canScroll && ((!by && c.at.y < r.bottom) || (!c.hand.fresh && performance.now() - c.since > 500))) c.canScroll = true;
    if (by && c.canScroll && c.moved) {
      el.scrollBy(0, by);
      follow();
    }
    raf.current = requestAnimationFrame(scroll);
  }, [follow, stage]);

  /** Fingers landed or lifted: go on from here with the ones that are down. */
  const regrip = useCallback(() => {
    const c = session.current;
    if (!c) return;
    c.base = { ...c.at, rotate: settleAngle(c.at.rotate) };
    c.from = [...c.fingers.values()].slice(0, 2).map((p) => ({ ...p }));
  }, []);

  const finish = useCallback(
    (keepIt: boolean) => {
      const c = session.current;
      if (!c) return;
      session.current = null;
      cancelAnimationFrame(raf.current);
      raf.current = 0;
      if (bin.current) bin.current.dataset.over = "";
      setInHand(null);
      const { getHome: home, commit: save, select: pick, note: say } = live.current;
      if (!keepIt || (!c.moved && !c.hand.fresh)) return;
      if (c.overBin) {
        if (!c.hand.fresh) {
          save(removeSticker(home(), c.hand.st.id));
          say("Sticker taken off.", true);
        }
        pick(null);
        tapFeel("success");
        return;
      }
      const area = stage.current?.getBoundingClientRect();
      const p = area ? { x: Math.min(area.right - 4, Math.max(area.left + 4, c.at.x)), y: Math.min(area.bottom - 4, Math.max(area.top + 4, c.at.y)) } : c.at;
      // Dragged back down to the drawer it came from: it stays in the drawer.
      if (c.hand.fresh && area && c.at.y > area.bottom + 12) return;
      const host = hostNear(p);
      if (!host?.dataset.stickerHost) return;
      const phone = window.matchMedia("(max-width: 639px)").matches;
      const spot = {
        anchor: host.dataset.stickerHost,
        ...placeOn(host.getBoundingClientRect(), p.x, p.y, host.dataset.stickerHost),
        rotate: Math.round(settleAngle(c.at.rotate)),
        scale: c.at.scale,
        ...(phone ? { keep: true } : { keep: undefined }),
      };
      const next = c.hand.fresh ? addSticker(home(), { ...c.hand.st, ...spot }) : updateSticker(home(), c.hand.st.id, spot);
      save(next);
      pick(c.hand.st.id);
      tapFeel("light");
    },
    [bin, hostNear, stage],
  );

  const begin = useCallback(
    (hand: InHand, at: Held, fingers: Map<number, Point>) => {
      const down = [...fingers.values()].slice(0, 2).map((p) => ({ ...p }));
      session.current = { hand, fingers, from: down, base: at, at, moved: false, overBin: false, straight: false, host: hostNear(at), canScroll: false, since: performance.now() };
      // The copy is drawn once the hand has moved (or straight away for a new
      // one), so a plain tap on a sticker doesn't make it jump.
      if (hand.fresh) {
        session.current.moved = true;
        setInHand(hand);
      }
      if (!raf.current) raf.current = requestAnimationFrame(scroll);
    },
    [hostNear, scroll],
  );

  /** Pull a new sticker out of the drawer. */
  const takeOut = useCallback(
    (e: PointerEvent | React.PointerEvent, sticker: Omit<ProfileSticker, "id" | "anchor" | "edge" | "x" | "y" | "rotate" | "scale">) => {
      if (session.current) return;
      const { getHome: home, note: say } = live.current;
      if (home().stickers.length >= MAX_STICKERS) {
        say(`A page holds up to ${MAX_STICKERS} stickers. Take one off to add another.`);
        return;
      }
      const size = stickerSize(sticker);
      if (!size) return;
      const fit = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sticker-fit")) || 1;
      const st: ProfileSticker = { ...sticker, id: newStickerId(), anchor: "", edge: "free", x: 50, y: 50, rotate: Math.round(Math.random() * 14 - 7), scale: 1 };
      tapFeel("light");
      // Held a little above the finger, where it can be seen.
      begin(
        { st, fresh: true, w: size.base * fit, h: (size.base * fit) / size.ratio },
        { x: e.clientX, y: e.clientY - 34, rotate: st.rotate, scale: 1 },
        new Map([[e.pointerId, { x: e.clientX, y: e.clientY }]]),
      );
    },
    [begin],
  );

  // The copy exists only once React has drawn it.
  useEffect(() => {
    if (inHand) paint();
  }, [inHand, paint]);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    // A finger on the page away from any sticker: half of a pinch, maybe.
    let waiting: { id: number; p: Point } | null = null;

    const lift = (id: string, fingers: Map<number, Point>) => {
      const st = live.current.getHome().stickers.find((x) => x.id === id);
      const box = Array.from(el.querySelectorAll<HTMLElement>(`[data-sticker-id="${id}"]`)).find((b) => b.offsetParent !== null);
      if (!st || !box) return false;
      const r = box.getBoundingClientRect();
      begin({ st, fresh: false, w: box.offsetWidth, h: box.offsetHeight }, { x: r.left + r.width / 2, y: r.top + r.height / 2, rotate: st.rotate, scale: st.scale }, fingers);
      return true;
    };

    const down = (e: PointerEvent) => {
      const p = { x: e.clientX, y: e.clientY };
      const c = session.current;
      if (c) {
        if (c.fingers.size < 2) {
          c.fingers.set(e.pointerId, p);
          regrip();
        }
        e.preventDefault();
        return;
      }
      if (!live.current.enabled || (e.pointerType === "mouse" && e.button !== 0)) return;
      const id = (e.target as HTMLElement).closest<HTMLElement>("[data-sticker-id]")?.dataset.stickerId;
      if (id) {
        live.current.select(id);
        lift(id, new Map([[e.pointerId, p]]));
        waiting = null;
        return;
      }
      if (waiting && live.current.selected && lift(live.current.selected, new Map([[waiting.id, waiting.p], [e.pointerId, p]]))) {
        waiting = null;
        e.preventDefault();
        return;
      }
      waiting = e.pointerType === "touch" ? { id: e.pointerId, p } : null;
    };
    const move = (e: PointerEvent) => {
      const p = { x: e.clientX, y: e.clientY };
      if (waiting?.id === e.pointerId) waiting.p = p;
      const c = session.current;
      if (!c?.fingers.has(e.pointerId)) return;
      const was = c.fingers.get(e.pointerId)!;
      if (!c.moved) {
        const start = c.from[[...c.fingers.keys()].indexOf(e.pointerId)] ?? was;
        if (Math.hypot(p.x - start.x, p.y - start.y) < 5) return;
        c.moved = true;
        setInHand(c.hand);
        if (c.fingers.size === 1) tapFeel("light");
      }
      c.fingers.set(e.pointerId, p);
      follow();
    };
    const up = (e: PointerEvent) => {
      if (waiting?.id === e.pointerId) waiting = null;
      const c = session.current;
      if (!c?.fingers.has(e.pointerId)) return;
      c.fingers.delete(e.pointerId);
      if (c.fingers.size > 0) regrip();
      else finish(true);
    };
    // The browser took the gesture for itself (a scroll, a system swipe): put it down where it is.
    const cancel = (e: PointerEvent) => {
      if (waiting?.id === e.pointerId) waiting = null;
      const c = session.current;
      if (!c?.fingers.has(e.pointerId)) return;
      finish(c.moved && !c.hand.fresh);
    };
    // While something is held the page mustn't scroll or zoom under it.
    const still = (e: TouchEvent) => {
      if (session.current && e.cancelable) e.preventDefault();
    };
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    document.addEventListener("touchmove", still, { passive: false });
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      document.removeEventListener("touchmove", still);
      cancelAnimationFrame(raf.current);
      raf.current = 0;
      session.current = null;
    };
  }, [begin, finish, follow, regrip, stage]);

  /** Is a sticker being held right now? (For a tap handler to ignore the end of one.) */
  const holding = useCallback(() => session.current !== null, []);

  return { inHand, takeOut, hostNear, holding };
}
