"use client";

// A sheet of paper to draw on, opened from the entry editor. The drawing is
// saved as an ordinary picture; the strokes are kept in this browser until
// then, so closing the sheet (or a crash) doesn't lose the drawing.

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  MARKER_ALPHA,
  SKETCH_INKS,
  SKETCH_PAPERS,
  SKETCH_RULINGS,
  SKETCH_SHAPES,
  SKETCH_SIZES,
  addPoint,
  drawPaper,
  drawStroke,
  hasInk,
  parseSketch,
  shapeSize,
  toolWidth,
  type InkContext,
  type SketchDoc,
  type SketchPaper,
  type SketchRuling,
  type SketchShape,
  type SketchStroke,
  type SketchTool,
} from "@/lib/sketch-ink";

const DRAFT_KEY = "inkwell-sketch-draft";
const DRAFT_MAX_CHARS = 3_000_000;
/** The saved picture is this many pixels on its long side. */
const EXPORT_LONG = 1600;
const PNG_MAX_CHARS = 4_700_000; // about 3.5 MB of file as base64

export type SketchSaveResult = { ok: true } | { ok: false; message: string };

const TOOLS: { id: SketchTool; label: string; hint: string }[] = [
  { id: "pen", label: "Pen", hint: "A fountain pen: slow lines are full, quick ones fine" },
  { id: "pencil", label: "Pencil", hint: "A thin, even line" },
  { id: "marker", label: "Marker", hint: "Broad and see-through, for colouring in" },
  { id: "eraser", label: "Eraser", hint: "Rub ink out" },
];

function ToolIcon({ tool }: { tool: SketchTool }) {
  const common = { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  switch (tool) {
    case "pen":
      return (<svg {...common}><path d="M12 3l5 8-5 10-5-10z" /><path d="M12 21v-8" /><circle cx="12" cy="11.5" r="1.3" /></svg>);
    case "pencil":
      return (<svg {...common}><path d="M4 20l1.2-4.6L16.5 4.1a1.6 1.6 0 0 1 2.3 0l1.1 1.1a1.6 1.6 0 0 1 0 2.3L8.6 18.8z" /><path d="M14.5 6.1l3.4 3.4" /></svg>);
    case "marker":
      return (<svg {...common}><path d="M9 4h6v9l-1.5 3h-3L9 13z" /><path d="M10.5 16v3.5h3V16" /><path d="M9 8h6" /></svg>);
    default:
      return (<svg {...common}><path d="M8.5 19L3.8 14.3a1.5 1.5 0 0 1 0-2.1l8-8a1.5 1.5 0 0 1 2.1 0l6.3 6.3a1.5 1.5 0 0 1 0 2.1L13.5 19z" /><path d="M8.5 19H20" /><path d="M8 8.3l7.7 7.7" /></svg>);
  }
}

function readDraft(): SketchDoc | null {
  try {
    return parseSketch(localStorage.getItem(DRAFT_KEY));
  } catch {
    return null;
  }
}

function clearDraft() {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch {
    /* private mode */
  }
}

export function SketchPad({
  onClose,
  onSave,
}: {
  onClose: () => void;
  /** Uploads the finished picture (a data URI) and puts it in the entry. */
  onSave: (dataUri: string) => Promise<SketchSaveResult>;
}) {
  const [tool, setTool] = useState<SketchTool>("pen");
  const [color, setColor] = useState(SKETCH_INKS[0].color);
  const [sizeId, setSizeId] = useState("medium");
  const [shape, setShape] = useState<SketchShape>("wide");
  const [paper, setPaper] = useState<SketchPaper>("cream");
  const [ruling, setRuling] = useState<SketchRuling>("plain");
  const [paperOpen, setPaperOpen] = useState(false);
  const [, setTick] = useState(0);
  const [note, setNote] = useState<{ text: string; error?: boolean } | null>(null);
  const [saving, setSaving] = useState(false);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const [mounted, setMounted] = useState(false);

  const strokes = useRef<SketchStroke[]>([]);
  const redo = useRef<SketchStroke[]>([]);
  /** What "Start over" took away, so Undo can bring it back. */
  const cleared = useRef<SketchStroke[] | null>(null);
  const current = useRef<SketchStroke | null>(null);
  const pointer = useRef<number | null>(null);
  const startedAt = useRef(0);
  const penSeen = useRef(false);
  const frame = useRef(0);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const paperRef = useRef<HTMLCanvasElement>(null);
  const inkRef = useRef<HTMLCanvasElement>(null);
  const liveRef = useRef<HTMLCanvasElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const settings = useRef({ shape, paper, ruling });
  settings.current = { shape, paper, ruling };

  const size = SKETCH_SIZES.find((s) => s.id === sizeId)?.size ?? 8;
  const { w: docW, h: docH } = shapeSize(shape);
  const rerender = useCallback(() => setTick((n) => n + 1), []);

  // ── Opening: bring back an unfinished drawing ─────────────────────────────
  useEffect(() => {
    setMounted(true);
    const draft = readDraft();
    if (draft && hasInk(draft.strokes)) {
      strokes.current = draft.strokes;
      setShape(draft.shape);
      setPaper(draft.paper);
      setRuling(draft.ruling);
      if (draft.paper === "night") setColor("#fdfcf8");
      setNote({ text: "Your unfinished drawing is back." });
    } else if (window.innerWidth < 640 && window.innerHeight > window.innerWidth) {
      // A phone held upright has more room for a tall sheet.
      setShape("tall");
    }
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const saveDraftSoon = useCallback(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      try {
        if (!hasInk(strokes.current)) {
          localStorage.removeItem(DRAFT_KEY);
          return;
        }
        const doc: SketchDoc = { v: 1, ...settings.current, strokes: strokes.current };
        const text = JSON.stringify(doc);
        if (text.length <= DRAFT_MAX_CHARS) localStorage.setItem(DRAFT_KEY, text);
      } catch {
        /* storage full or unavailable: the drawing is still on screen */
      }
    }, 350);
  }, []);

  useEffect(() => () => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    cancelAnimationFrame(frame.current);
  }, []);

  // ── Fitting the sheet into the space there is ─────────────────────────────
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const fit = () => {
      const availW = stage.clientWidth - 16;
      const availH = stage.clientHeight - 16;
      if (availW <= 0 || availH <= 0) return;
      const k = Math.min(availW / docW, availH / docH);
      setBox({ w: Math.max(40, Math.floor(docW * k)), h: Math.max(40, Math.floor(docH * k)) });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(stage);
    return () => ro.disconnect();
  }, [docW, docH, mounted]);

  const ratio = box
    ? Math.min(2, Math.max(1, ((typeof window !== "undefined" ? window.devicePixelRatio : 1) || 1) * (box.w / docW)))
    : 1;

  const ctxOf = useCallback((canvas: HTMLCanvasElement | null) => {
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return null;
    ctx.setTransform(canvas.width / docW, 0, 0, canvas.height / docH, 0, 0);
    return ctx;
  }, [docW, docH]);

  const redrawInk = useCallback(() => {
    const ctx = ctxOf(inkRef.current);
    if (!ctx) return;
    ctx.clearRect(0, 0, docW, docH);
    for (const s of strokes.current) drawStroke(ctx as unknown as InkContext, s);
  }, [ctxOf, docW, docH]);

  // Canvas sizes follow the sheet; everything is drawn again after a resize.
  useEffect(() => {
    if (!box) return;
    const pw = Math.round(docW * ratio);
    const ph = Math.round(docH * ratio);
    for (const c of [paperRef.current, inkRef.current, liveRef.current]) {
      if (c && (c.width !== pw || c.height !== ph)) {
        c.width = pw;
        c.height = ph;
      }
    }
    const pctx = ctxOf(paperRef.current);
    if (pctx) drawPaper(pctx as unknown as InkContext, paper, ruling, docW, docH);
    redrawInk();
  }, [box, ratio, docW, docH, paper, ruling, ctxOf, redrawInk]);

  // ── Drawing ──────────────────────────────────────────────────────────────
  const paintLive = useCallback(() => {
    frame.current = 0;
    const s = current.current;
    if (!s) return;
    if (s.tool === "eraser") {
      // Erasing twice erases nothing more, so the whole rub goes straight onto the ink.
      const ink = ctxOf(inkRef.current);
      if (ink) drawStroke(ink as unknown as InkContext, s);
      return;
    }
    const live = ctxOf(liveRef.current);
    if (!live) return;
    live.clearRect(0, 0, docW, docH);
    drawStroke(live as unknown as InkContext, s);
  }, [ctxOf, docW, docH]);

  const schedule = useCallback(() => {
    if (!frame.current) frame.current = requestAnimationFrame(paintLive);
  }, [paintLive]);

  const toDoc = useCallback((e: { clientX: number; clientY: number }) => {
    const rect = liveRef.current!.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * docW,
      y: ((e.clientY - rect.top) / rect.height) * docH,
    };
  }, [docW, docH]);

  const dropCurrent = useCallback(() => {
    current.current = null;
    pointer.current = null;
    const live = ctxOf(liveRef.current);
    live?.clearRect(0, 0, docW, docH);
  }, [ctxOf, docW, docH]);

  const onPointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (saving) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const isPen = e.pointerType === "pen";
    if (isPen) penSeen.current = true;
    // Once a stylus is in use, a resting hand shouldn't draw.
    if (e.pointerType === "touch" && penSeen.current) return;
    if (pointer.current !== null) {
      if (!isPen) return;
      // The pen arrived while a palm was drawing: the palm's line goes.
      if (current.current?.tool === "eraser") redrawInk();
      dropCurrent();
    }
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* the pointer is already gone */
    }
    pointer.current = e.pointerId;
    startedAt.current = e.timeStamp;
    const realPressure = isPen && e.pressure > 0 && e.pressure !== 0.5;
    const s: SketchStroke = { tool, color, size, pressure: realPressure, pts: [] };
    const p = toDoc(e);
    addPoint(s, p.x, p.y, e.pressure || 0.5, 0);
    current.current = s;
    setNote(null);
    schedule();
  }, [saving, tool, color, size, toDoc, schedule, dropCurrent, redrawInk]);

  const onPointerMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = current.current;
    if (!s || e.pointerId !== pointer.current) return;
    const native = e.nativeEvent;
    const events = typeof native.getCoalescedEvents === "function" ? native.getCoalescedEvents() : [];
    const list = events.length > 0 ? events : [native];
    let changed = false;
    for (const ev of list) {
      const p = toDoc(ev);
      if (ev.pointerType === "pen" && ev.pressure > 0 && ev.pressure !== 0.5) s.pressure = true;
      if (addPoint(s, p.x, p.y, ev.pressure || 0.5, ev.timeStamp - startedAt.current)) changed = true;
    }
    if (changed) schedule();
  }, [toDoc, schedule]);

  const finish = useCallback((e: React.PointerEvent<HTMLCanvasElement>, cancelled: boolean) => {
    const s = current.current;
    if (!s || e.pointerId !== pointer.current) return;
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    if (cancelled) {
      if (s.tool === "eraser") redrawInk();
      dropCurrent();
      return;
    }
    const ink = ctxOf(inkRef.current);
    if (ink) drawStroke(ink as unknown as InkContext, s);
    dropCurrent();
    // An eraser rub on an empty sheet isn't worth keeping.
    if (s.tool === "eraser" && !hasInk(strokes.current)) return;
    strokes.current.push(s);
    redo.current = [];
    cleared.current = null;
    saveDraftSoon();
    rerender();
  }, [ctxOf, dropCurrent, redrawInk, saveDraftSoon, rerender]);

  // ── Undo, redo, start over ───────────────────────────────────────────────
  const undo = useCallback(() => {
    if (current.current) return;
    if (strokes.current.length === 0 && cleared.current) {
      strokes.current = cleared.current;
      cleared.current = null;
    } else {
      const s = strokes.current.pop();
      if (!s) return;
      redo.current.push(s);
    }
    redrawInk();
    saveDraftSoon();
    rerender();
  }, [redrawInk, saveDraftSoon, rerender]);

  const redoOne = useCallback(() => {
    if (current.current) return;
    const s = redo.current.pop();
    if (!s) return;
    strokes.current.push(s);
    redrawInk();
    saveDraftSoon();
    rerender();
  }, [redrawInk, saveDraftSoon, rerender]);

  const startOver = useCallback(() => {
    if (current.current || strokes.current.length === 0) return;
    cleared.current = strokes.current;
    strokes.current = [];
    redo.current = [];
    redrawInk();
    saveDraftSoon();
    setNote({ text: "Cleared. Undo brings it back." });
    rerender();
  }, [redrawInk, saveDraftSoon, rerender]);

  const canUndo = strokes.current.length > 0 || !!cleared.current;
  const canRedo = redo.current.length > 0;
  const drawn = hasInk(strokes.current);

  // ── Keys ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        if (!saving) onClose();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        e.stopPropagation();
        if (e.shiftKey) redoOne();
        else undo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        e.stopPropagation();
        redoOne();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [undo, redoOne, onClose, saving]);

  // ── Paper choices ────────────────────────────────────────────────────────
  const pickPaper = (id: SketchPaper) => {
    setPaper(id);
    // Dark ink on dark paper (or the reverse) can't be seen: start with one that can.
    if (id === "night" && (color === "#1a2744" || color === "#111111")) setColor("#fdfcf8");
    if (id !== "night" && color === "#fdfcf8" && paper === "night") setColor("#1a2744");
    saveDraftSoon();
  };

  // ── Saving ───────────────────────────────────────────────────────────────
  const save = useCallback(async () => {
    if (saving || !hasInk(strokes.current)) return;
    setSaving(true);
    setNote({ text: "Adding your drawing…" });
    try {
      const k = EXPORT_LONG / Math.max(docW, docH);
      const outW = Math.round(docW * k);
      const outH = Math.round(docH * k);
      const ink = document.createElement("canvas");
      ink.width = outW;
      ink.height = outH;
      const ictx = ink.getContext("2d");
      const out = document.createElement("canvas");
      out.width = outW;
      out.height = outH;
      const octx = out.getContext("2d");
      if (!ictx || !octx) throw new Error("no canvas");
      ictx.setTransform(k, 0, 0, k, 0, 0);
      for (const s of strokes.current) drawStroke(ictx as unknown as InkContext, s);
      octx.setTransform(k, 0, 0, k, 0, 0);
      drawPaper(octx as unknown as InkContext, paper, ruling, docW, docH);
      octx.setTransform(1, 0, 0, 1, 0, 0);
      octx.drawImage(ink, 0, 0);
      let uri = out.toDataURL("image/png");
      if (uri.length > PNG_MAX_CHARS) uri = out.toDataURL("image/jpeg", 0.9);
      const result = await onSave(uri);
      if (result.ok) {
        if (saveTimer.current) clearTimeout(saveTimer.current);
        clearDraft();
        onClose();
        return;
      }
      setNote({ text: `${result.message} Your drawing is still here.`, error: true });
    } catch {
      setNote({ text: "The drawing couldn't be saved as a picture. It is still here; try again.", error: true });
    } finally {
      setSaving(false);
    }
  }, [saving, docW, docH, paper, ruling, onSave, onClose]);

  if (!mounted) return null;

  const cursorSize = box ? Math.max(6, Math.round(toolWidth(tool, size) * (box.w / docW))) : 8;

  return createPortal(
    <div className="sketch-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget && !saving) onClose(); }}>
      <div className="sketch-sheet" role="dialog" aria-modal="true" aria-label="Draw a picture" tabIndex={-1} ref={dialogRef}>
        <header className="sketch-head">
          <h2 className="sketch-title">Draw</h2>
          <div className="sketch-head-tools">
            <button type="button" className="sketch-btn" onClick={undo} disabled={!canUndo} title="Undo (⌘Z)" aria-label="Undo">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9 14L4 9l5-5" /><path d="M4 9h10a6 6 0 0 1 0 12h-3" /></svg>
            </button>
            <button type="button" className="sketch-btn" onClick={redoOne} disabled={!canRedo} title="Redo (⇧⌘Z)" aria-label="Redo">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M15 14l5-5-5-5" /><path d="M20 9H10a6 6 0 0 0 0 12h3" /></svg>
            </button>
            <button type="button" className="sketch-btn sketch-btn-text" onClick={startOver} disabled={strokes.current.length === 0}>Start over</button>
            <button type="button" className={`sketch-btn sketch-btn-text${paperOpen ? " is-on" : ""}`} onClick={() => setPaperOpen((v) => !v)} aria-expanded={paperOpen}>Paper</button>
          </div>
          <button type="button" className="sketch-btn sketch-close" onClick={() => { if (!saving) onClose(); }} aria-label="Close" title={drawn ? "Close (your drawing is kept for next time)" : "Close"}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </header>

        {paperOpen && (
          <div className="sketch-paper-row">
            <fieldset className="sketch-group">
              <legend>Shape</legend>
              {SKETCH_SHAPES.map((s) => (
                <button key={s.id} type="button" className={`sketch-chip${shape === s.id ? " is-on" : ""}`} aria-pressed={shape === s.id}
                  onClick={() => { setShape(s.id); saveDraftSoon(); }}>{s.label}</button>
              ))}
            </fieldset>
            <fieldset className="sketch-group">
              <legend>Paper</legend>
              {SKETCH_PAPERS.map((p) => (
                <button key={p.id} type="button" className={`sketch-chip${paper === p.id ? " is-on" : ""}`} aria-pressed={paper === p.id} onClick={() => pickPaper(p.id)}>
                  <span className="sketch-chip-dot" style={{ background: p.color }} />{p.label}
                </button>
              ))}
            </fieldset>
            <fieldset className="sketch-group">
              <legend>Ruling</legend>
              {SKETCH_RULINGS.map((r) => (
                <button key={r.id} type="button" className={`sketch-chip${ruling === r.id ? " is-on" : ""}`} aria-pressed={ruling === r.id}
                  onClick={() => { setRuling(r.id); saveDraftSoon(); }}>{r.label}</button>
              ))}
            </fieldset>
          </div>
        )}

        <div className="sketch-stage" ref={stageRef}>
          <div className="sketch-page" style={box ? { width: box.w, height: box.h } : { visibility: "hidden" }}>
            <canvas ref={paperRef} className="sketch-layer" aria-hidden />
            <canvas ref={inkRef} className="sketch-layer" aria-hidden />
            <canvas
              ref={liveRef}
              className="sketch-layer sketch-layer-top"
              role="img"
              aria-label="The sheet you are drawing on"
              style={{ ["--sketch-cursor" as string]: `${cursorSize}px` }}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={(e) => finish(e, false)}
              onPointerCancel={(e) => finish(e, true)}
              onContextMenu={(e) => e.preventDefault()}
            />
          </div>
        </div>

        <div className="sketch-tools">
          <div className="sketch-tool-row" role="group" aria-label="Tool">
            {TOOLS.map((t) => (
              <button key={t.id} type="button" className={`sketch-tool${tool === t.id ? " is-on" : ""}`} aria-pressed={tool === t.id} title={t.hint} onClick={() => setTool(t.id)}>
                <ToolIcon tool={t.id} />
                <span>{t.label}</span>
              </button>
            ))}
          </div>
          <div className="sketch-size-row" role="group" aria-label="Size">
            {SKETCH_SIZES.map((s) => (
              <button key={s.id} type="button" className={`sketch-size${sizeId === s.id ? " is-on" : ""}`} aria-pressed={sizeId === s.id} aria-label={s.label} title={s.label} onClick={() => setSizeId(s.id)}>
                <span style={{ width: Math.min(22, 3 + s.size * 0.65), height: Math.min(22, 3 + s.size * 0.65) }} />
              </button>
            ))}
          </div>
          <div className="sketch-ink-row" role="group" aria-label="Ink colour">
            {SKETCH_INKS.map((c) => (
              <button key={c.id} type="button" className={`sketch-ink${color === c.color ? " is-on" : ""}`} aria-pressed={color === c.color} aria-label={c.label} title={c.label}
                disabled={tool === "eraser"}
                onClick={() => setColor(c.color)}>
                <span style={{ background: c.color, opacity: tool === "marker" ? MARKER_ALPHA + 0.25 : 1 }} />
              </button>
            ))}
          </div>
        </div>

        <footer className="sketch-foot">
          <p className={`sketch-note${note?.error ? " is-error" : ""}`} role={note?.error ? "alert" : "status"}>
            {note?.text ?? (drawn ? "It goes into your entry as a picture. You can add a caption and a description there." : "Draw with a finger, a mouse or a stylus.")}
          </p>
          <button type="button" className="sketch-done" onClick={save} disabled={!drawn || saving}>
            {saving ? "Adding…" : "Add to entry"}
          </button>
        </footer>
      </div>
    </div>,
    document.body,
  );
}
