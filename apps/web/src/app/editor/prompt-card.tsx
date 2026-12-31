"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  PROMPT_KINDS, drawPrompt, isWeeklyPrompt, lastWeekOf, loadSeen, occasionPage, promptById, rememberSeen, saveSeen,
  weekLabel, weekNumber, weekStart, weeklyPrompt,
  type PromptKind, type WritingPrompt,
} from "@/lib/writing-prompts";

// The writing prompt above the page: an index card with this week's prompt
// (the same for everyone) or one drawn from the box. It never goes into the
// entry's text. While the card is out, the entry is marked as written from
// that prompt (`entries.writing_prompt`); putting the card away removes the
// mark.

type Deck = "week" | "any" | PromptKind;

const DECKS: { id: Deck; label: string }[] = [
  { id: "week", label: "This week’s" },
  { id: "any", label: "Surprise me" },
  ...PROMPT_KINDS,
];

export function PromptCard({
  promptId,
  onChange,
  onClose,
  onUseTitle,
  canUseTitle,
  quiet,
  compact,
}: {
  /** The prompt on the card. */
  promptId: string;
  onChange: (id: string) => void;
  /** Put the card away (and take the mark off the entry). */
  onClose: () => void;
  onUseTitle: (title: string) => void;
  /** The entry has no title yet. */
  canUseTitle: boolean;
  /** The writer has started writing: fold the box of other prompts away. */
  quiet: boolean;
  /** A published entry: just say which prompt it came from. */
  compact?: boolean;
}) {
  const prompt = promptById(promptId);
  const thisWeek = useMemo(() => weeklyPrompt(), []);
  const [deck, setDeck] = useState<Deck>(() => (promptId === thisWeek.id ? "week" : "any"));
  const [history, setHistory] = useState<string[]>([]);
  const [browsing, setBrowsing] = useState(false);
  const [entries, setEntries] = useState<number | null>(null);
  const seenRef = useRef<string[] | null>(null);

  const weekly = !!prompt && isWeeklyPrompt(prompt.id);
  const isThisWeeks = !!prompt && prompt.id === thisWeek.id;

  // How many people have written from the weekly prompt (shown only when
  // someone has).
  useEffect(() => {
    setEntries(null);
    if (!weekly || !prompt) return;
    let cancelled = false;
    fetch(`/api/writing-prompts/${prompt.id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const n = d?.data?.entries;
        if (!cancelled && typeof n === "number") setEntries(n);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [weekly, prompt]);

  if (!prompt) return null;

  const show = (next: WritingPrompt, nextDeck: Deck) => {
    if (next.id === prompt.id) { setDeck(nextDeck); return; }
    setHistory((h) => [...h.slice(-19), prompt.id]);
    setDeck(nextDeck);
    onChange(next.id);
  };

  const draw = (from: Deck) => {
    if (from === "week") { show(thisWeek, "week"); return; }
    const kind = from === "any" ? null : from;
    const seen = seenRef.current ?? (seenRef.current = loadSeen());
    const next = drawPrompt(kind, seen, prompt.id);
    seenRef.current = rememberSeen(seen, next, kind);
    saveSeen(seenRef.current);
    show(next, from);
  };

  const back = () => {
    const previous = history[history.length - 1];
    if (!previous) return;
    setHistory((h) => h.slice(0, -1));
    setDeck(previous === thisWeek.id ? "week" : deck === "week" ? "any" : deck);
    onChange(previous);
  };

  const monday = weekly ? (isThisWeeks ? weekStart(weekNumber()) : lastWeekOf(prompt.id)) : null;
  const kindLabel = PROMPT_KINDS.find((k) => k.id === prompt.kind)?.label ?? "";
  const label = compact
    ? "Written from the prompt"
    : isThisWeeks
      ? "This week’s prompt"
      : weekly
        ? "A weekly prompt"
        : occasionPage(prompt.id)
          ? "New Year"
          : "A prompt";
  const aside = compact || occasionPage(prompt.id) ? null : weekly ? (monday ? weekLabel(monday) : null) : kindLabel;
  const showBox = !compact && !occasionPage(prompt.id) && (!quiet || browsing);

  return (
    <section className={`prompt-card${compact ? " prompt-card--compact" : ""}`} aria-label="Writing prompt">
      <header className="prompt-card-head">
        <span className="prompt-card-label">
          {label}
          {aside && <span className="prompt-card-aside">{aside}</span>}
        </span>
        <button type="button" className="prompt-card-close" onClick={onClose}
          aria-label={compact ? "Remove the prompt from this entry" : "Put the prompt away"}
          title={compact ? "Remove the prompt from this entry" : "Put the prompt away"}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <line x1="6" y1="6" x2="18" y2="18" /><line x1="18" y1="6" x2="6" y2="18" />
          </svg>
        </button>
      </header>

      {/* Keyed so a new card slides in. */}
      <div className="prompt-card-body" key={prompt.id} aria-live="polite">
        <h2 className="prompt-card-title">{prompt.title}</h2>
        {!compact && <p className="prompt-card-text">{prompt.prompt}</p>}
      </div>

      {!compact && isThisWeeks && (
        <p className="prompt-card-shared">
          Everyone on Inkwell has this one this week.
          {entries !== null && entries > 0 && (
            <>
              {" "}
              <a href={`/prompts/${prompt.id}`} target="_blank" rel="noopener">
                {entries === 1 ? "Read the entry so far" : `Read the ${entries} entries so far`} ↗
              </a>
            </>
          )}
        </p>
      )}

      {!compact && (
        <div className="prompt-card-actions">
          {canUseTitle && (
            <button type="button" onClick={() => onUseTitle(prompt.title)}>Use as my title</button>
          )}
          {showBox ? (
            <>
              {history.length > 0 && <button type="button" onClick={back}>← Back</button>}
              <button type="button" className="prompt-card-another" onClick={() => draw(deck === "week" ? "any" : deck)}>
                Another prompt
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="23 4 23 10 17 10" /><path d="M20.5 15a9 9 0 1 1-2.1-9.4L23 10" />
                </svg>
              </button>
            </>
          ) : !occasionPage(prompt.id) && (
            <button type="button" onClick={() => setBrowsing(true)}>Another prompt</button>
          )}
        </div>
      )}

      {showBox && (
        <div className="prompt-card-decks" role="group" aria-label="Kinds of prompt">
          {DECKS.map((d) => (
            <button key={d.id} type="button" className="prompt-card-deck" aria-pressed={deck === d.id}
              onClick={() => draw(d.id)}>
              {d.label}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

/** The quiet link on a blank page that takes the card out. */
export function PromptInvite({ onOpen }: { onOpen: () => void }) {
  return (
    <button type="button" className="prompt-invite" onClick={onOpen}>
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="5" width="18" height="14" rx="1.5" /><line x1="3" y1="9.5" x2="21" y2="9.5" /><line x1="7" y1="13.5" x2="15" y2="13.5" />
      </svg>
      Need an idea?
    </button>
  );
}
