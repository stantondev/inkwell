"use client";

import { useEffect, useLayoutEffect, useRef } from "react";

import { SCENE_ANCHOR } from "@/lib/page-looks";
import { clearSpot, needsClearing, placedElsewhere, type Box, type Obstacle } from "@/lib/sticker-clear";

/**
 * Keeps stickers off a card's words where the writer couldn't have seen them
 * land there.
 *
 * On phones, a card's text runs the full width under stickers placed on a wide
 * screen. And with a Look on, every card has a new shape, so a sticker placed
 * without one can end up on the writer's picture or name (the other way round
 * once the Look is off). The same goes for one placed on a phone, seen on a
 * computer: a Look's cards aren't the same shape on both. Such a sticker moves to the nearest spot on its card
 * where it covers nothing (or, failing that, the least). Only where it's drawn
 * changes, never what's saved, so it goes back by itself.
 *
 * One placed where it's being shown is left alone, whatever it covers: the
 * writer saw it and put it there. `data-keep` is one placed on a phone and
 * `data-dressed` one placed with a Look on. The rules are in lib/sticker-clear.ts.
 *
 * Works on any sticker with `data-x` and `data-y`: its own left and top.
 */
const PHONE = "(max-width: 639px)";
const STICKERS = ".sticker-layer, [data-sticker-id]";

/** Rects (relative to the host) of the words and controls a sticker shouldn't cover. */
function obstacles(host: HTMLElement, origin: DOMRect): Obstacle[] {
  const out: Obstacle[] = [];
  const add = (r: DOMRect, weight: number) => {
    if (r.width < 1 || r.height < 1) return;
    out.push({ l: r.left - origin.left, t: r.top - origin.top, r: r.right - origin.left, b: r.bottom - origin.top, weight });
  };
  const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) =>
      n.parentElement?.closest(STICKERS) || !n.textContent?.trim()
        ? NodeFilter.FILTER_REJECT
        : NodeFilter.FILTER_ACCEPT,
  });
  const range = document.createRange();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    range.selectNodeContents(n);
    const weight = n.parentElement?.closest("h1") ? 3 : 1;
    for (const r of Array.from(range.getClientRects())) add(r, weight);
  }
  for (const el of Array.from(host.querySelectorAll<HTMLElement>("a, button, input, textarea, select, svg, .avatar-with-frame"))) {
    if (el.closest(STICKERS)) continue;
    add(el.getBoundingClientRect(), el.matches(".avatar-with-frame") ? 3 : 1);
  }
  // Words a Look draws itself (a window's title, "Admit one"): not text on the page, but read all the same.
  for (const el of Array.from(host.querySelectorAll<HTMLElement>(".lk-card"))) {
    const drawn = getComputedStyle(el, "::before");
    if (!/"[^"]*[a-z0-9]/i.test(drawn.content) || drawn.display === "none") continue;
    const own = getComputedStyle(el);
    const px = (v: string) => parseFloat(v) || 0;
    const r = el.getBoundingClientRect();
    const h = px(drawn.height);
    if (drawn.position === "absolute") {
      add(new DOMRect(r.left + px(own.borderLeftWidth) + px(drawn.left), r.top + px(own.borderTopWidth) + px(drawn.top), px(drawn.width), h), 1);
    } else {
      const top = r.top + px(own.borderTopWidth) + px(own.paddingTop) + px(drawn.marginTop);
      add(new DOMRect(r.left, top, r.width, h + px(drawn.paddingTop) + px(drawn.paddingBottom)), 1);
    }
  }
  return out;
}

interface GuardOptions {
  /** Also move those only in the way on a small screen. */
  phones?: boolean;
  /** Where the card is, when its stickers are drawn on a sheet over it: a selector, beside the sheet. */
  card?: string;
}

/** Is this card laid out as a Look has it on a computer? (`--lk-big` in looks.css, so it follows the page's own width.) */
export function onWideLook(card: Element): boolean {
  return getComputedStyle(card).getPropertyValue("--lk-big").trim() === "1";
}

/** Moves this card's stickers clear, or back. */
export function clearStickers(host: HTMLElement, { phones = true, card }: GuardOptions = {}) {
  const stickers = Array.from(host.querySelectorAll<HTMLElement>("[data-x]"));
  if (stickers.length === 0) return;
  for (const s of stickers) {
    s.dataset.set = ""; // seen to: one waiting out of sight can show (globals.css)
    if (s.dataset.moved === undefined) continue;
    s.style.left = s.dataset.x!;
    s.style.top = s.dataset.y!;
    delete s.dataset.moved;
  }
  // Not [data-look]: a reader's own Classic view puts that on the body.
  const page = { look: !!host.closest(".lk-page"), wide: onWideLook(host), phone: phones && window.matchMedia(PHONE).matches };
  const what = (s: HTMLElement) => ({ keep: s.dataset.keep !== undefined, look: s.dataset.dressed !== undefined });
  const inTheWay = stickers.filter((s) => needsClearing(what(s), page));
  if (inTheWay.length === 0) return;

  const origin = host.getBoundingClientRect();
  if (origin.width === 0) return; // not on screen: measured when it is
  const words = obstacles((card && host.parentElement?.querySelector<HTMLElement>(card)) || host, origin);
  const boxOf = (s: HTMLElement): Box => {
    const r = s.getBoundingClientRect();
    return { l: r.left - origin.left, t: r.top - origin.top, r: r.right - origin.left, b: r.bottom - origin.top };
  };
  const down = stickers.filter((s) => !inTheWay.includes(s)).map(boxOf);

  for (const s of inTheWay) {
    const box = boxOf(s);
    const w = box.r - box.l;
    const h = box.b - box.t;
    const elsewhere = placedElsewhere(what(s), page);
    const to = clearSpot(
      { x: box.l + w / 2, y: box.t + h / 2, w, h },
      { w: origin.width, h: origin.height },
      elsewhere ? words : words.map((o) => ({ ...o, weight: 1 })),
      elsewhere ? down : [],
    );
    if (to) {
      s.style.left = `${to.x}px`;
      s.style.top = `${to.y}px`;
      s.dataset.moved = "";
      down.push({ l: to.x - w / 2, t: to.y - h / 2, r: to.x + w / 2, b: to.y + h / 2 });
    } else down.push(box);
  }
}

/** Every card in `root`, now (the page has just changed Looks). The scene at the top has no words to keep clear. */
export function clearAllStickers(root: ParentNode | null) {
  root?.querySelectorAll<HTMLElement>(`.sticker-host:not([data-sticker-host="${SCENE_ANCHOR}"])`).forEach((host) => clearStickers(host));
}

export function StickerTextGuard({ phones = true, card }: GuardOptions) {
  const ref = useRef<HTMLSpanElement>(null);
  const hostOf = () => ref.current?.closest<HTMLElement>(".sticker-host, [data-sticker-host]") ?? null;

  // After every drawing, before it's seen: an editor may have just moved one.
  useLayoutEffect(() => {
    const host = hostOf();
    if (host) clearStickers(host, { phones, card });
  });

  useEffect(() => {
    const host = hostOf();
    if (!host) return;
    let frame = 0;
    const run = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => clearStickers(host, { phones, card }));
    };
    // Fonts and pictures change where the words wrap.
    document.fonts?.ready.then(run).catch(() => {});
    document.fonts?.addEventListener?.("loadingdone", run);
    const ro = new ResizeObserver(run);
    ro.observe(host);
    const mq = window.matchMedia(PHONE);
    mq.addEventListener("change", run);
    return () => {
      cancelAnimationFrame(frame);
      document.fonts?.removeEventListener?.("loadingdone", run);
      ro.disconnect();
      mq.removeEventListener("change", run);
    };
  }, [phones, card]);
  return <span ref={ref} hidden />;
}
