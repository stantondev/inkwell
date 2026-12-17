"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FloatingPopup } from "./floating-popup";
import { AvatarWithFrame } from "./avatar-with-frame";
import { FollowButton } from "@/app/[username]/follow-button";
import { WriteLetterButton } from "@/app/[username]/write-letter-button";
import {
  cardLook,
  cardUsername,
  inCommonLine,
  sinceLine,
  whenWritten,
  type CallingCard,
} from "@/lib/calling-card";
import { trackFeature } from "@/lib/usage";

/**
 * Calling cards: rest the pointer on a writer's name and a small paper card
 * opens with who they are, their latest entry, and Follow or Write a letter.
 *
 * Mounted once in AppShell and works by listening on the document, so a name
 * needs nothing but `data-calling-card={username}` on its link (server
 * components included), or on the name inside a link that covers a whole row.
 * @mentions inside posts already carry `data-mention`,
 * so they have cards too, old posts included.
 *
 * Cards that open too eagerly and cover what you're reading are the usual
 * complaint about these, so: the pointer has to come to rest on a name (not
 * cross it, and not have a name scroll under it), nothing opens until the
 * card is ready to show, scrolling puts it away, and a card that was closed
 * stays closed until the pointer leaves that name. Mouse and keyboard only:
 * on a touch screen a tap opens the page, as ever.
 */

const NAMES = "[data-calling-card], a.mention[data-mention]";
const PREFETCH_AFTER = 150;
const OPEN_AFTER = 500;
/** Moving on to another name while a card is open. */
const SWITCH_AFTER = 250;
/** The pointer counts as resting once it has been still this long. */
const STILL_FOR = 70;
/** Long enough to cross the gap between the name and its card. */
const CLOSE_AFTER = 220;
const KEEP_FOR = 60_000;

const cache = new Map<string, { at: number; card: Promise<CallingCard | null> }>();

function loadCard(username: string): Promise<CallingCard | null> {
  const key = username.toLowerCase();
  const kept = cache.get(key);
  if (kept && Date.now() - kept.at < KEEP_FOR) return kept.card;
  const card = fetch(`/api/users/${encodeURIComponent(username)}/card`)
    .then(async (res) => {
      if (res.ok) return (await res.json()).data as CallingCard;
      // 404 = there's no card for this person; anything else may pass.
      if (res.status !== 404) cache.delete(key);
      return null;
    })
    .catch(() => {
      cache.delete(key);
      return null;
    });
  cache.set(key, { at: Date.now(), card });
  return card;
}

function usernameOf(name: HTMLElement): string | null {
  const link = name.closest("a");
  if (!link || name.isContentEditable) return null;
  return cardUsername({
    name: name.dataset.callingCard ?? name.dataset.mention,
    origin: link.origin,
    pathname: link.pathname,
    siteOrigin: window.location.origin,
  });
}

interface OpenCard {
  card: CallingCard;
  link: HTMLElement;
  key: number;
}

export function CallingCards({ signedIn }: { signedIn: boolean }) {
  const [open, setOpen] = useState<OpenCard | null>(null);
  const openRef = useRef<OpenCard | null>(null);
  const anchorRef = useRef<HTMLElement | null>(null);
  const closeRef = useRef<() => void>(() => {});
  const pathname = usePathname();

  const show = useCallback((next: OpenCard | null) => {
    openRef.current = next;
    anchorRef.current = next?.link ?? null;
    setOpen(next);
  }, []);

  useEffect(() => {
    let pending: HTMLElement | null = null;
    let dismissed: HTMLElement | null = null;
    let timers: ReturnType<typeof setTimeout>[] = [];
    let closing: ReturnType<typeof setTimeout> | null = null;
    let lastMove = 0;
    let count = 0;

    const cancel = () => {
      timers.forEach(clearTimeout);
      timers = [];
      pending = null;
    };
    const keepOpen = () => {
      if (closing) clearTimeout(closing);
      closing = null;
    };
    const close = () => {
      cancel();
      keepOpen();
      if (openRef.current) show(null);
    };
    const dismiss = (link: HTMLElement | null) => {
      dismissed = link ?? openRef.current?.link ?? pending;
      close();
    };
    closeRef.current = () => dismiss(null);

    const start = (link: HTMLElement, after: number, byPointer: boolean) => {
      const username = usernameOf(link);
      if (!username) return;
      cancel();
      pending = link;
      timers.push(setTimeout(() => void loadCard(username), Math.min(PREFETCH_AFTER, after)));
      const tryOpen = async () => {
        const still = performance.now() - lastMove;
        if (byPointer && still < STILL_FOR) {
          timers.push(setTimeout(tryOpen, STILL_FOR - still));
          return;
        }
        const card = await loadCard(username);
        if (pending !== link) return;
        cancel();
        if (!card || !link.isConnected) return;
        keepOpen();
        show({ card, link, key: ++count });
        trackFeature("calling_cards");
      };
      timers.push(setTimeout(tryOpen, after));
    };

    const onMove = (e: PointerEvent) => {
      // Browsers send a "move" when the page scrolls under a still pointer.
      if (e.pointerType !== "mouse" || (e.movementX === 0 && e.movementY === 0)) return;
      lastMove = performance.now();
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest(".calling-card")) {
        cancel();
        keepOpen();
        return;
      }
      const link = target?.closest<HTMLElement>(NAMES) ?? null;
      if (link !== dismissed) dismissed = null;
      if (link && link === openRef.current?.link) {
        cancel();
        keepOpen();
        return;
      }
      if (openRef.current && !closing) closing = setTimeout(close, CLOSE_AFTER);
      if (!link || link === dismissed || e.buttons) cancel();
      else if (link !== pending) start(link, openRef.current ? SWITCH_AFTER : OPEN_AFTER, true);
    };
    const onLeaveWindow = () => {
      cancel();
      if (openRef.current && !closing) closing = setTimeout(close, CLOSE_AFTER);
    };
    const onDown = (e: PointerEvent) => {
      const link = e.target instanceof Element ? e.target.closest<HTMLElement>(NAMES) : null;
      // Pressing a name opens the page (or starts a selection): no card.
      if (link) dismiss(link);
      else cancel();
    };
    const onScroll = () => {
      if (openRef.current) close();
      else if (!focusedName()) cancel();
    };
    // Focus lands on the link; the name may be the link or inside it.
    const nameIn = (el: EventTarget | null): HTMLElement | null =>
      !(el instanceof HTMLAnchorElement) ? null : el.matches(NAMES) ? el : el.querySelector<HTMLElement>(NAMES);
    const focusedName = () => nameIn(document.activeElement);
    const onFocus = (e: FocusEvent) => {
      const link = nameIn(e.target);
      if (link && (e.target as Element).matches(":focus-visible")) start(link, OPEN_AFTER, false);
    };
    const onBlur = (e: FocusEvent) => {
      const link = nameIn(e.target);
      if (!link) return;
      if (link === pending) cancel();
      // Focus going into the card (a click on its buttons) keeps it.
      if (link === openRef.current?.link && !(e.relatedTarget instanceof Element && e.relatedTarget.closest(".calling-card"))) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && pending) dismiss(pending);
    };

    const root = document.documentElement;
    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerdown", onDown, { passive: true });
    document.addEventListener("scroll", onScroll, { passive: true, capture: true });
    document.addEventListener("focusin", onFocus);
    document.addEventListener("focusout", onBlur);
    document.addEventListener("keydown", onKey);
    root.addEventListener("pointerleave", onLeaveWindow);
    return () => {
      cancel();
      keepOpen();
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("scroll", onScroll, { capture: true });
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("focusout", onBlur);
      document.removeEventListener("keydown", onKey);
      root.removeEventListener("pointerleave", onLeaveWindow);
    };
  }, [show]);

  // A new page: the name the card hung from is gone.
  useEffect(() => {
    closeRef.current();
  }, [pathname]);

  if (!open) return null;
  return (
    <FloatingPopup
      key={open.key}
      anchorRef={anchorRef}
      open
      onClose={() => closeRef.current()}
      placement="bottom"
      align="start"
      // Above other floating layers: names in the footnotes pop-up have cards too.
      style={{ overflow: "visible", overflowY: "visible", zIndex: 10000 }}
    >
      <Card card={open.card} signedIn={signedIn} onNavigate={() => closeRef.current()} />
    </FloatingPopup>
  );
}

function Card({ card, signedIn, onNavigate }: { card: CallingCard; signedIn: boolean; onNavigate: () => void }) {
  const look = cardLook(card);
  const name = card.display_name || card.username;
  const page = `/${card.username}`;
  const { relationship, latest_entry: latest } = card;

  return (
    <div
      role="group"
      aria-label={`About ${name}`}
      className={`calling-card calling-card--${look.corners}${relationship === "pen_pals" ? " calling-card--pal" : ""}`}
      style={look.vars as React.CSSProperties}
      onClickCapture={(e) => {
        // Following or answering a request changes what the card says next time.
        if ((e.target as Element).closest("button")) cache.delete(card.username.toLowerCase());
      }}
    >
      <div className="calling-card-who">
        <Link href={page} onClick={onNavigate} tabIndex={-1} aria-hidden="true">
          <AvatarWithFrame
            url={card.avatar_url}
            name={name}
            size={56}
            frame={card.avatar_frame}
            animation={card.avatar_animation}
            subscriptionTier={card.subscription_tier}
          />
        </Link>
        <div className="min-w-0">
          <Link href={page} onClick={onNavigate} className="calling-card-name">{name}</Link>
          <p className="calling-card-handle">
            @{card.username}
            {card.pronouns && <> · {card.pronouns}</>}
          </p>
        </div>
      </div>

      {card.status && <p className="calling-card-status">{card.status}</p>}
      {card.bio && <p className="calling-card-bio">{card.bio}</p>}

      <div className="calling-card-latest">
        {latest && (
          <>
            <p className="calling-card-small">Latest entry, {whenWritten(latest.published_at)}</p>
            <Link href={`${page}/${latest.slug}`} onClick={onNavigate} className="calling-card-entry">{latest.title}</Link>
          </>
        )}
        <p className="calling-card-small">{inCommonLine(card.in_common) ?? sinceLine(card)}</p>
      </div>

      <div className="calling-card-actions">
        {relationship === "self" ? (
          <Link href="/settings/profile" onClick={onNavigate} className="calling-card-button">Edit profile</Link>
        ) : !signedIn ? (
          <Link href={`/get-started?follow=${encodeURIComponent(card.username)}`} onClick={onNavigate} className="calling-card-button">Follow</Link>
        ) : relationship === "pen_pals" ? (
          <span className="calling-card-state">Pen pals ✓</span>
        ) : relationship === "following" ? (
          <span className="calling-card-state">Following</span>
        ) : (
          <FollowButton targetUsername={card.username} initialState={relationship === "incoming" ? "incoming" : "idle"} />
        )}
        {card.letter_access && <WriteLetterButton username={card.username} request={card.letter_access === "request"} />}
      </div>
    </div>
  );
}
