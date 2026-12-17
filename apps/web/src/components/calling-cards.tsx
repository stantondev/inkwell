"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FloatingPopup } from "./floating-popup";
import { AvatarWithFrame } from "./avatar-with-frame";
import { FollowButton } from "@/app/[username]/follow-button";
import { WriteLetterButton } from "@/app/[username]/write-letter-button";
import {
  abroadSinceLine,
  cardHandle,
  cardLook,
  inCommonLine,
  sinceLine,
  whenWritten,
  type CallingCard,
  type FediverseCard,
} from "@/lib/calling-card";
import { trackFeature } from "@/lib/usage";

/**
 * Calling cards: rest the pointer on a writer's name and a small paper card
 * opens with who they are, their latest entry, and Follow or Write a letter.
 *
 * Mounted once in AppShell and works by listening on the document, so a name
 * needs nothing but `data-calling-card={username}` on its link (server
 * components included), or on the name inside a link that covers a whole row.
 * @mentions inside posts are found by their class, so they have cards too, old
 * posts included. Fediverse people go by `user@server`; only accounts Inkwell
 * has already met have a card.
 *
 * Cards that open too eagerly and cover what you're reading are the usual
 * complaint about these, so: the pointer has to come to rest on a name (not
 * cross it, and not have a name scroll under it), nothing opens until the
 * card is ready to show, scrolling puts it away, and a card that was closed
 * stays closed until the pointer leaves that name. Mouse and keyboard only:
 * on a touch screen a tap opens the page, as ever.
 */

const NAMES = "[data-calling-card], a.mention:not(.hashtag)";
const PREFETCH_AFTER = 150;
const OPEN_AFTER = 500;
/** Moving on to another name while a card is open. */
const SWITCH_AFTER = 250;
/** The pointer counts as resting once it has been still this long. */
const STILL_FOR = 70;
/** Long enough to cross the gap between the name and its card. */
const CLOSE_AFTER = 220;
const KEEP_FOR = 60_000;

type AnyCard = { member: CallingCard } | { abroad: FediverseCard };

const cache = new Map<string, { at: number; card: Promise<AnyCard | null> }>();

function loadCard(handle: string): Promise<AnyCard | null> {
  const key = handle.toLowerCase();
  const abroad = handle.includes("@");
  const kept = cache.get(key);
  if (kept && Date.now() - kept.at < KEEP_FOR) return kept.card;
  const url = abroad
    ? `/api/fediverse/card?handle=${encodeURIComponent(handle)}`
    : `/api/users/${encodeURIComponent(handle)}/card`;
  const card = fetch(url)
    .then(async (res): Promise<AnyCard | null> => {
      if (res.ok) {
        const { data } = await res.json();
        return abroad ? { abroad: data } : { member: data };
      }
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

function handleOf(name: HTMLElement): string | null {
  const link = name.closest("a");
  if (!link || name.isContentEditable) return null;
  return cardHandle({
    name: name.dataset.callingCard ?? name.dataset.mention,
    mention: name.classList.contains("mention"),
    origin: link.origin,
    pathname: link.pathname,
    siteOrigin: window.location.origin,
  });
}

interface OpenCard {
  card: AnyCard;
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
      // First, so a name crossed on the way here doesn't open in its place.
      cancel();
      const handle = handleOf(link);
      if (!handle) return;
      pending = link;
      timers.push(setTimeout(() => void loadCard(handle), Math.min(PREFETCH_AFTER, after)));
      const tryOpen = async () => {
        const still = performance.now() - lastMove;
        if (byPointer && still < STILL_FOR) {
          timers.push(setTimeout(tryOpen, STILL_FOR - still));
          return;
        }
        const card = await loadCard(handle);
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
      {"abroad" in open.card ? (
        <CardFromAbroad card={open.card.abroad} signedIn={signedIn} onNavigate={() => closeRef.current()} />
      ) : (
        <Card card={open.card.member} signedIn={signedIn} onNavigate={() => closeRef.current()} />
      )}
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

/** Someone on another server: Inkwell's own paper with an airmail edge. */
function CardFromAbroad({ card, signedIn, onNavigate }: { card: FediverseCard; signedIn: boolean; onNavigate: () => void }) {
  const { latest_entry: latest, relationship } = card;
  const mutual = card.follows_you && relationship === "following";
  const away = card.profile_url && { href: card.profile_url, target: "_blank", rel: "noopener noreferrer nofollow" };

  return (
    <div
      role="group"
      aria-label={`About ${card.display_name}`}
      className={`calling-card calling-card--abroad${mutual ? " calling-card--pal" : ""}`}
      onClickCapture={(e) => {
        if ((e.target as Element).closest("button")) cache.delete(`${card.username}@${card.domain}`.toLowerCase());
      }}
    >
      <div className="calling-card-who">
        <AvatarWithFrame url={card.avatar_url} name={card.display_name} size={56} />
        <div className="min-w-0">
          {away ? <a {...away} className="calling-card-name">{card.display_name}</a> : <span className="calling-card-name">{card.display_name}</span>}
          <p className="calling-card-handle">
            @{card.username}@{card.domain}
            {card.bot && <> · bot</>}
          </p>
        </div>
      </div>

      {card.bio && <p className="calling-card-bio">{card.bio}</p>}

      <div className="calling-card-latest">
        {latest && (
          <>
            <p className="calling-card-small">Latest post on Inkwell, {whenWritten(latest.published_at)}</p>
            <Link href={`/fediverse/${latest.id}`} onClick={onNavigate} className="calling-card-entry">{latest.title}</Link>
          </>
        )}
        <p className="calling-card-small">
          {card.follows_you && <>{mutual ? "You follow each other" : "Follows you"} · </>}
          {abroadSinceLine(card)}
        </p>
      </div>

      <div className="calling-card-actions">
        {signedIn ? (
          <FollowAbroad remoteActorId={card.remote_actor_id} initial={relationship} />
        ) : (
          away && <a {...away} className="calling-card-button">See their profile ↗</a>
        )}
        {card.letter_access && <WriteLetterButton username={card.username} remoteActorId={card.remote_actor_id} />}
      </div>
    </div>
  );
}

function FollowAbroad({ remoteActorId, initial }: { remoteActorId: string; initial: FediverseCard["relationship"] }) {
  const [state, setState] = useState<FediverseCard["relationship"] | "sending">(initial);
  const [failed, setFailed] = useState(false);

  async function follow() {
    setState("sending");
    setFailed(false);
    try {
      const res = await fetch("/api/search/fediverse/follow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ remote_actor_id: remoteActorId }),
      });
      if (!res.ok) throw new Error();
      const { data } = await res.json();
      setState(data?.status === "accepted" ? "following" : "requested");
    } catch {
      setState(null);
      setFailed(true);
    }
  }

  if (state === "following") return <span className="calling-card-state">Following ✓</span>;
  if (state === "requested") {
    return <span className="calling-card-state" title="Their server hasn't confirmed yet">Follow requested</span>;
  }
  return (
    <div>
      <button type="button" onClick={follow} disabled={state === "sending"} className="calling-card-button">
        {state === "sending" ? "Following…" : "Follow"}
      </button>
      {failed && <p className="calling-card-small" role="alert">That didn&rsquo;t go through. Try again.</p>}
    </div>
  );
}
