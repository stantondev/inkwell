"use client";

import Link from "next/link";
import { useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";

import type { ProfileHome, ProfileSticker } from "@/lib/profile-home";
import { MAX_STICKERS } from "@/lib/home-edit";
import { STICKER_PACKS, StickerArt, stickerDef } from "@/lib/stickers";
import { StickerMaker } from "@/app/arrange/sticker-maker";
import type { StickerEditing } from "@/app/arrange/sticker-editing";
import s from "./decorate.module.css";

export type Loose = Pick<ProfileSticker, "key" | "image_id" | "ratio" | "outline" | "gift_id">;

/**
 * The sticker drawer: a row to flick through. Pull one up onto the page, or
 * tap it and it lands in the middle of what's on screen.
 */
export function StickerSheet({
  home,
  library,
  isPlus,
  accent,
  startWithGifts,
  onPull,
  onTap,
  note,
}: {
  home: ProfileHome;
  library: StickerEditing;
  isPlus: boolean;
  accent: string;
  startWithGifts: boolean;
  onPull: (e: React.PointerEvent, st: Loose) => void;
  onTap: (st: Loose) => void;
  note: (text: string) => void;
}) {
  const { own, gifts } = library;
  const [pack, setPack] = useState<string>(startWithGifts ? "gifts" : STICKER_PACKS[0].id);
  const [file, setFile] = useState<File | null>(null);
  const [tidy, setTidy] = useState(false);
  const press = useRef<{ id: number; x: number; y: number; pulled: boolean } | null>(null);
  const full = home.stickers.length >= MAX_STICKERS;
  const onPage = new Set(home.stickers.map((x) => x.gift_id).filter(Boolean));

  const tabs = [
    ...(gifts.length > 0 || startWithGifts ? [{ id: "gifts", label: "Gifts" }] : []),
    { id: "own", label: "Yours" },
    ...STICKER_PACKS.map((p) => ({ id: p.id, label: p.label })),
  ];
  const chosen = STICKER_PACKS.find((p) => p.id === pack);
  const locked = !!chosen?.plus && !isPlus;

  /** Up out of the row = take it to the page; along the row = just looking. */
  const grip = (st: Loose, off?: string) => ({
    onPointerDown: (e: React.PointerEvent) => {
      press.current = { id: e.pointerId, x: e.clientX, y: e.clientY, pulled: false };
      // A finger stays with the button it landed on; a mouse has to be told to.
      if (e.pointerType === "mouse") e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: React.PointerEvent) => {
      const p = press.current;
      if (!p || p.id !== e.pointerId || p.pulled || off) return;
      const dx = e.clientX - p.x;
      const dy = e.clientY - p.y;
      // A mouse doesn't scroll the row by dragging, so any way up will do.
      if (dy < -10 && (e.pointerType === "mouse" || -dy > Math.abs(dx))) {
        p.pulled = true;
        onPull(e, st);
      }
    },
    onClick: () => {
      if (press.current?.pulled) return;
      if (off) note(off);
      else onTap(st);
    },
  });

  const items: { id: string; label: string; st: Loose; face: React.ReactNode; ratio: number; outline?: boolean; off?: string; extra?: React.ReactNode }[] =
    pack === "gifts"
      ? gifts.map((g) => {
          const def = g.key === "upload" ? null : stickerDef(g.key);
          const who = g.from ? g.from.display_name || `@${g.from.username}` : "a pen pal";
          return {
            id: g.id,
            label: `${def?.label ?? "A sticker"} from ${who}`,
            st: { key: g.key, gift_id: g.id, ...(g.key === "upload" ? { image_id: g.image_id ?? undefined, ratio: g.ratio, outline: g.outline } : {}) },
            // eslint-disable-next-line @next/next/no-img-element
            face: def ? <StickerArt def={def} /> : g.url ? <img src={g.url} alt="" className="sticker-picture" draggable={false} /> : null,
            ratio: def ? def.viewBox[0] / def.viewBox[1] : g.ratio,
            outline: g.key === "upload" && g.outline,
            off: onPage.has(g.id) ? "That gift is already on your page." : undefined,
            extra: <span className={s.from}>{who}</span>,
          };
        })
      : pack === "own"
        ? own.stickers.map((o) => ({
            id: o.id,
            label: o.name || "Your sticker",
            st: { key: "upload", image_id: o.image_id, ratio: o.ratio, outline: o.outline },
            // eslint-disable-next-line @next/next/no-img-element
            face: <img src={o.url} alt="" className="sticker-picture" draggable={false} />,
            ratio: o.ratio,
            outline: o.outline,
          }))
        : (chosen?.stickers ?? []).map((def) => ({
            id: def.key,
            label: def.label,
            st: { key: def.key },
            face: <StickerArt def={def} />,
            ratio: def.viewBox[0] / def.viewBox[1],
            off: locked ? `${chosen!.label} comes with Plus.` : undefined,
          }));

  return (
    <div className={s.sheet} style={{ "--sticker-accent": accent } as CSSProperties}>
      <div className={s.packs} role="tablist" aria-label="Sticker packs">
        {tabs.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={pack === t.id} className={s.pack} onClick={() => { setPack(t.id); setTidy(false); }}>
            {t.label}
          </button>
        ))}
      </div>
      <div className={s.stickers} role="tabpanel" aria-label={tabs.find((t) => t.id === pack)?.label}>
        {pack === "own" && !own.blockedReason && own.stickers.length < own.limit && (
          <label className={s.make}>
            <span aria-hidden="true">＋</span>
            Make one from a picture
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) setFile(f);
              }}
            />
          </label>
        )}
        {items.map((it) => (
          <span key={it.id} className={s.item}>
            <button
              type="button"
              className={`${s.sticky} ${it.outline ? "sticker-outline" : ""}`}
              data-off={it.off || full ? "" : undefined}
              aria-label={`Stick on ${it.label}`}
              title={it.label}
              {...grip(it.st, full ? `Your page is full: ${MAX_STICKERS} stickers. Take one off to add another.` : it.off)}
            >
              <span style={{ aspectRatio: `${it.ratio}`, width: `${Math.min(100, it.ratio * 100)}%` }}>{it.face}</span>
            </button>
            {it.extra}
            {tidy && pack === "own" && (
              <button
                type="button"
                className={s.toss}
                aria-label={`Delete ${it.label}`}
                onClick={() => {
                  const o = own.stickers.find((x) => x.id === it.id);
                  if (o && confirm("Delete this sticker? It comes off your page too.")) void library.deleteOwn(o);
                }}
              >
                ✕
              </button>
            )}
          </span>
        ))}
      </div>
      <p className={s.sheetFoot}>
        {pack === "own" && own.blockedReason ? (
          own.blockedReason
        ) : pack === "gifts" ? (
          "From your pen pals. Each one goes on your page once."
        ) : locked ? (
          <><Link href="/settings/billing">{chosen!.label} comes with Plus</Link></>
        ) : pack === "own" && own.stickers.length > 0 ? (
          <>
            {own.stickers.length} of {own.limit} made.{" "}
            <button type="button" className={s.link} onClick={() => setTidy(!tidy)}>{tidy ? "Done" : "Delete some"}</button>
          </>
        ) : (
          "Pull one up onto your page, or tap it."
        )}
      </p>
      {file &&
        createPortal(
          <StickerMaker
            file={file}
            maxBytes={own.maxBytes}
            onCancel={() => setFile(null)}
            onSaved={(made) => {
              setFile(null);
              library.addOwn(made);
              if (!full) onTap({ key: "upload", image_id: made.image_id, ratio: made.ratio, outline: made.outline });
            }}
          />,
          document.body,
        )}
    </div>
  );
}
