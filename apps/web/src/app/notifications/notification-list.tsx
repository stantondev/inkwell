"use client";

import { useState, useCallback, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { StampArt } from "@/components/stamp-art";

import {
  type Notification,
  notificationText,
  decodeEntities,
  getEntryHref,
  getActorInfo,
  getNotificationHref,
} from "@/lib/notification-format";
import {
  NOTIFICATIONS_ARRIVED_EVENT,
  type NotificationsArrivedDetail,
} from "@/components/live-nav-counts";

// ─── Time formatting ───────────────────────────────────────────
function timeAgo(isoString: string): string {
  const diff = Date.now() - new Date(isoString).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(isoString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

// ─── Date grouping ─────────────────────────────────────────────
// Days are counted in `timeZone`. The server renders in UTC and the browser
// switches to the reader's own zone after hydration; computing local days
// during render made the "Today"/"Yesterday" headings differ between the
// server and the phone (React error #418) for anyone west of UTC at night.
function dayIndex(date: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone, year: "numeric", month: "numeric", day: "numeric",
  }).formatToParts(date);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return Math.floor(Date.UTC(get("year"), get("month") - 1, get("day")) / 86_400_000);
}

function getDateGroup(isoString: string, timeZone: string): string {
  const diff = dayIndex(new Date(), timeZone) - dayIndex(new Date(isoString), timeZone);
  if (diff <= 0) return "Today";
  if (diff === 1) return "Yesterday";
  if (diff <= 6) return "This week";
  return "Earlier";
}

function groupByDate(
  notifications: Notification[],
  timeZone: string
): { label: string; items: Notification[] }[] {
  const groups: { label: string; items: Notification[] }[] = [];
  let currentLabel: string | null = null;

  for (const n of notifications) {
    const label = getDateGroup(n.inserted_at, timeZone);
    if (label !== currentLabel) {
      groups.push({ label, items: [] });
      currentLabel = label;
    }
    groups[groups.length - 1].items.push(n);
  }

  return groups;
}


// ─── Notification icons ────────────────────────────────────────
export function NotificationIcon({
  type,
  data,
}: {
  type: string;
  data?: Record<string, unknown>;
}) {
  if (type === "stamp") {
    const stampType = (data?.stamp_type as string | undefined) ?? "felt";
    return (
      <StampArt
        type={stampType}
        width={18}
        emoji={data?.emoji as string | undefined}
        emojiUrl={data?.emoji_url as string | undefined}
        className="notification-stamp-art"
      />
    );
  }
  if (type === "like") {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 16 20"
        fill="currentColor"
        style={{ color: "var(--accent)" }}
        aria-hidden="true"
      >
        <path d="M8 1C8 1 1 8.5 1 12.5a7 7 0 0 0 14 0C15 8.5 8 1 8 1Z" />
      </svg>
    );
  }
  if (type === "comment" || type === "comment_added") {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ color: "var(--accent)" }}
        aria-hidden="true"
      >
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
    );
  }
  if (type === "reply") {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ color: "var(--accent)" }}
        aria-hidden="true"
      >
        <polyline points="9 17 4 12 9 7" />
        <path d="M20 18v-2a4 4 0 0 0-4-4H4" />
      </svg>
    );
  }
  if (type === "mention") {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ color: "var(--accent)" }}
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-3.92 7.94" />
      </svg>
    );
  }
  if (type === "follow_request") {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ color: "var(--accent)" }}
        aria-hidden="true"
      >
        <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="8.5" cy="7" r="4" />
        <line x1="20" y1="8" x2="20" y2="14" />
        <line x1="23" y1="11" x2="17" y2="11" />
      </svg>
    );
  }
  if (type === "follow_accepted") {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ color: "var(--accent)" }}
        aria-hidden="true"
      >
        <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="8.5" cy="7" r="4" />
        <polyline points="17 11 19 13 23 9" />
      </svg>
    );
  }
  if (type === "letter" || type === "pen_pal_match") {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ color: "var(--accent)" }}
        aria-hidden="true"
      >
        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
        <polyline points="22,6 12,13 2,6"/>
      </svg>
    );
  }
  if (type === "tip") {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ color: "var(--accent)" }}
        aria-hidden="true"
      >
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
        <line x1="12" y1="10" x2="12" y2="16"/>
        <line x1="9" y1="13" x2="15" y2="13"/>
      </svg>
    );
  }
  if (type === "new_entry" || type === "first_entry") {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ color: "var(--accent)" }}
        aria-hidden="true"
      >
        <path d="M12 19l7-7 3 3-7 7-3-3z" />
        <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
        <path d="M2 2l7.586 7.586" />
        <circle cx="11" cy="11" r="2" />
      </svg>
    );
  }
  if (type === "ink") {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 16 20"
        fill="currentColor"
        style={{ color: "var(--accent)" }}
        aria-hidden="true"
      >
        <path d="M8 1C8 1 1 8.5 1 12.5a7 7 0 0 0 14 0C15 8.5 8 1 8 1Z" />
      </svg>
    );
  }
  if (type === "reprint") {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ color: "var(--accent)" }}
        aria-hidden="true"
      >
        <polyline points="17 1 21 5 17 9" />
        <path d="M3 11V9a4 4 0 0 1 4-4h14" />
        <polyline points="7 23 3 19 7 15" />
        <path d="M21 13v2a4 4 0 0 1-4 4H3" />
      </svg>
    );
  }
  if (type === "margin_note") {
    // Pen nib / writing icon
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ color: "var(--accent)" }}
        aria-hidden="true"
      >
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
      </svg>
    );
  }
  if (type === "invite_accepted") {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ color: "var(--accent)" }}
        aria-hidden="true"
      >
        <line x1="22" y1="2" x2="11" y2="13" />
        <polygon points="22 2 15 22 11 13 2 9 22 2" />
      </svg>
    );
  }
  if (type === "fediverse_mention") {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ color: "var(--accent)" }}
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="10" />
        <line x1="2" y1="12" x2="22" y2="12" />
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </svg>
    );
  }
  if (type === "sticker_gift") {
    // A little gift tag
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: "var(--accent)" }} aria-hidden="true">
        <path d="M20 12v9H4v-9" />
        <rect x="2" y="7" width="20" height="5" />
        <path d="M12 21V7" />
        <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" />
      </svg>
    );
  }
  if (type === "guestbook") {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ color: "var(--accent)" }}
        aria-hidden="true"
      >
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
        <line x1="12" y1="6" x2="12" y2="14" />
        <line x1="8" y1="10" x2="16" y2="10" />
      </svg>
    );
  }
  if (type === "fediverse_follow") {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ color: "var(--accent)" }}
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="10" />
        <line x1="2" y1="12" x2="22" y2="12" />
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </svg>
    );
  }
  if (type === "circle_response" || type === "circle_mention" || type === "circle_new_member" || type === "circle_prompt" || type === "circle_prompt_response" || type === "circle_owner") {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ color: "#b8860b" }}
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="10" />
        <circle cx="12" cy="12" r="6" />
        <circle cx="12" cy="12" r="2" />
      </svg>
    );
  }
  if (type === "poll_comment" || type === "poll_mention") {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ color: "var(--accent)" }}
        aria-hidden="true"
      >
        <rect x="4" y="14" width="4" height="6" rx="1" />
        <rect x="10" y="8" width="4" height="12" rx="1" />
        <rect x="16" y="4" width="4" height="16" rx="1" />
      </svg>
    );
  }
  if (type === "writer_plan_subscribe") {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ color: "var(--accent)" }}
        aria-hidden="true"
      >
        <line x1="12" y1="1" x2="12" y2="23" />
        <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
      </svg>
    );
  }
  if (
    type === "feedback_status_change" ||
    type === "feedback_comment" ||
    type === "feedback_vote" ||
    type === "feedback_mention"
  ) {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ color: "var(--accent)" }}
        aria-hidden="true"
      >
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
      </svg>
    );
  }
  if (type === "report") {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ color: "var(--danger)" }}
        aria-hidden="true"
      >
        <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
        <line x1="4" y1="22" x2="4" y2="15" />
      </svg>
    );
  }
  if (type === "warning") {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ color: "var(--danger)" }}
        aria-hidden="true"
      >
        <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
        <line x1="12" y1="9" x2="12" y2="13" />
        <line x1="12" y1="17" x2="12.01" y2="17" />
      </svg>
    );
  }
  return null;
}


// ─── Server sync ───────────────────────────────────────────────
function markAsReadOnServer(ids: string[]): Promise<void> {
  if (ids.length === 0) return Promise.resolve();
  return fetch("/api/notifications", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ids }),
  })
    .then(() => {})
    .catch(() => {});
}

// ─── Accept/Reject inline ──────────────────────────────────────
function AcceptRejectInline({
  username,
  notificationId,
  onAction,
}: {
  username: string;
  notificationId: string;
  onAction: (id: string) => void;
}) {
  const [state, setState] = useState<
    "idle" | "loading" | "accepted" | "declined" | "expired"
  >("idle");

  async function handleAccept(e: React.MouseEvent) {
    e.stopPropagation();
    setState("loading");
    try {
      const res = await fetch(`/api/follow/${username}/accept`, {
        method: "POST",
      });
      if (res.ok) {
        setState("accepted");
        onAction(notificationId);
      } else if (res.status === 404) {
        // Follow request was cancelled by the sender
        setState("expired");
        onAction(notificationId);
      } else {
        setState("idle");
      }
    } catch {
      setState("idle");
    }
  }

  async function handleDecline(e: React.MouseEvent) {
    e.stopPropagation();
    setState("loading");
    try {
      const res = await fetch(`/api/follow/${username}/reject`, {
        method: "DELETE",
      });
      if (res.ok) {
        setState("declined");
        onAction(notificationId);
      } else if (res.status === 404) {
        // Follow request was already cancelled
        setState("expired");
        onAction(notificationId);
      } else {
        setState("idle");
      }
    } catch {
      setState("idle");
    }
  }

  if (state === "accepted") {
    return (
      <span
        className="inline-flex items-center gap-1 text-xs font-medium mt-2 px-3 py-1 rounded-full"
        style={{ background: "var(--accent-light)", color: "var(--accent)" }}
      >
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="20 6 9 17 4 12" />
        </svg>
        Accepted
      </span>
    );
  }
  if (state === "declined") {
    return (
      <span
        className="text-xs mt-2 inline-block"
        style={{ color: "var(--muted)" }}
      >
        Declined
      </span>
    );
  }
  if (state === "expired") {
    return (
      <span
        className="text-xs mt-2 inline-block italic"
        style={{ color: "var(--muted)" }}
      >
        This request is no longer active
      </span>
    );
  }

  return (
    <div className="flex gap-2 mt-2">
      <button
        onClick={handleAccept}
        disabled={state === "loading"}
        className="text-xs px-4 py-1.5 rounded-full font-medium transition-opacity disabled:opacity-50"
        style={{ background: "var(--accent)", color: "#fff" }}
      >
        {state === "loading" ? "..." : "Accept"}
      </button>
      <button
        onClick={handleDecline}
        disabled={state === "loading"}
        className="text-xs px-4 py-1.5 rounded-full font-medium border transition-colors disabled:opacity-50"
        style={{ borderColor: "var(--border)", color: "var(--muted)" }}
      >
        Decline
      </button>
    </div>
  );
}

// ─── Reply to a fediverse mention ──────────────────────────────
// A mention leaves only a notification behind, so Reply first saves the post
// on Inkwell, then opens it with the footnote box ready. A footnote there goes
// back to their server as a reply in the thread.
function MentionReplyButton({
  notificationId,
  onOpen,
}: {
  notificationId: string;
  onOpen: () => void;
}) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "loading">("idle");
  const [error, setError] = useState<string | null>(null);

  async function handleReply(e: React.MouseEvent) {
    e.stopPropagation();
    setState("loading");
    setError(null);
    try {
      const res = await fetch(`/api/notifications/${notificationId}/reply`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      const id = data?.data?.remote_entry_id;
      if (res.ok && id) {
        onOpen();
        router.push(`/fediverse/${id}?from=mention&reply=1#comments`);
        return;
      }
      setError(data?.error || "Couldn't open that post. Try again in a moment.");
    } catch {
      setError("Couldn't open that post. Try again in a moment.");
    }
    setState("idle");
  }

  return (
    <div className="mt-2">
      <button
        onClick={handleReply}
        disabled={state === "loading"}
        className="text-xs px-4 py-1.5 rounded-full font-medium border transition-colors disabled:opacity-50"
        style={{ borderColor: "var(--accent)", color: "var(--accent)" }}
      >
        {state === "loading" ? "Opening\u2026" : "Reply"}
      </button>
      {error && (
        <p className="text-xs mt-1" role="alert" style={{ color: "var(--danger)" }}>
          {error}
        </p>
      )}
    </div>
  );
}

// ─── Fediverse Follow Back ─────────────────────────────────────
/**
 * Block a fediverse account that just followed you (it stops following you
 * and its server is told). Shows "Bot" for accounts that say they're automated.
 */
function BlockFediverseFollowerButton({
  remoteActorId,
  handle,
  bot,
}: {
  remoteActorId: string;
  handle: string;
  bot: boolean;
}) {
  const [state, setState] = useState<"idle" | "confirm" | "loading" | "blocked" | "error">("idle");

  async function block(e: React.MouseEvent) {
    e.stopPropagation();
    setState("loading");
    try {
      const res = await fetch("/api/fediverse-blocks/actors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ remote_actor_id: remoteActorId }),
      });
      setState(res.ok ? "blocked" : "error");
    } catch {
      setState("error");
    }
  }

  const botTag = bot ? (
    <span className="ppf-bot-tag mt-2" title="This account says it's automated">Bot</span>
  ) : null;

  if (state === "blocked") {
    return (
      <>
        {botTag}
        <span className="text-xs mt-2" style={{ color: "var(--muted)" }}>
          Blocked. {handle} no longer follows you.
        </span>
      </>
    );
  }

  if (state === "confirm" || state === "loading" || state === "error") {
    return (
      <span className="inline-flex flex-wrap items-center gap-2 mt-2 text-xs" onClick={(e) => e.stopPropagation()}>
        <span style={{ color: "var(--muted)" }}>
          {state === "error" ? "That didn't work." : `Block ${handle}?`}
        </span>
        <button
          type="button"
          onClick={block}
          disabled={state === "loading"}
          className="ppf-danger"
        >
          {state === "loading" ? "…" : state === "error" ? "Try again" : "Block"}
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setState("idle");
          }}
          className="ppf-cancel"
        >
          Cancel
        </button>
      </span>
    );
  }

  return (
    <>
      {botTag}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setState("confirm");
        }}
        className="text-xs mt-2 px-3 py-1 rounded-full border"
        style={{ borderColor: "var(--border)", color: "var(--muted)" }}
      >
        Block
      </button>
    </>
  );
}

function FediverseFollowBackButton({
  apId,
  isFollowingBack,
}: {
  apId: string;
  isFollowingBack?: boolean;
}) {
  const [state, setState] = useState<
    "idle" | "loading" | "pending" | "following" | "error"
  >(isFollowingBack ? "following" : "idle");

  async function handleFollow(e: React.MouseEvent) {
    e.stopPropagation();
    setState("loading");
    try {
      const res = await fetch("/api/fediverse/follow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ap_id: apId }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.data?.already_following) {
          setState("following");
        } else {
          setState(
            data.data?.status === "accepted" ? "following" : "pending"
          );
        }
      } else if (res.status === 401) {
        setState("error");
      } else {
        setState("idle");
      }
    } catch {
      setState("idle");
    }
  }

  if (state === "following") {
    return (
      <span
        className="inline-flex items-center gap-1 text-xs font-medium mt-2 px-3 py-1 rounded-full"
        style={{ background: "var(--accent-light)", color: "var(--accent)" }}
      >
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="20 6 9 17 4 12" />
        </svg>
        Following
      </span>
    );
  }
  if (state === "pending") {
    return (
      <span
        className="text-xs mt-2 inline-block px-3 py-1 rounded-full border"
        style={{ borderColor: "var(--border)", color: "var(--muted)" }}
      >
        Requested
      </span>
    );
  }
  if (state === "error") {
    return (
      <span
        className="text-xs mt-2 inline-block"
        style={{ color: "var(--muted)" }}
      >
        Could not follow
      </span>
    );
  }

  return (
    <button
      onClick={handleFollow}
      disabled={state === "loading"}
      className="text-xs mt-2 px-4 py-1.5 rounded-full font-medium border transition-colors disabled:opacity-50"
      style={{ borderColor: "var(--accent)", color: "var(--accent)" }}
    >
      {state === "loading" ? "..." : "Follow Back"}
    </button>
  );
}

// ─── Main component ────────────────────────────────────────────
export function NotificationList({
  initialNotifications,
  initialHasMore = false,
  autoMarkRead = false,
  serverUnreadCount = 0,
}: {
  initialNotifications: Notification[];
  initialHasMore?: boolean;
  autoMarkRead?: boolean;
  serverUnreadCount?: number;
}) {
  const router = useRouter();
  const [notifications, setNotifications] = useState(initialNotifications);
  // Older pages, loaded on request. `page` is the last page of the full list
  // fetched so far.
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loadingMore, setLoadingMore] = useState<"older" | "unread" | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [removeError, setRemoveError] = useState(false);
  const autoMarkDoneRef = useRef(false);

  // Unread notifications can sit beyond the loaded page, so counting only what's
  // on screen under-reports and hides the "Mark all read" button — leaving the
  // sidebar badge (which uses the server's full count) stuck with no way to
  // clear it. Track the server total alongside the loaded one.
  const [serverUnread, setServerUnread] = useState(serverUnreadCount);
  const loadedUnread = notifications.filter((n) => !n.read).length;
  const unreadCount = Math.max(loadedUnread, serverUnread);
  const [timeZone, setTimeZone] = useState("UTC");
  useEffect(() => {
    try { setTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"); } catch { /* keep UTC */ }
  }, []);
  const groups = useMemo(() => groupByDate(notifications, timeZone), [notifications, timeZone]);

  // Auto-mark all notifications as read on mount when setting is enabled
  useEffect(() => {
    if (!autoMarkRead || autoMarkDoneRef.current) return;
    const hasUnread =
      initialNotifications.some((n) => !n.read) || serverUnreadCount > 0;
    if (!hasUnread) return;
    autoMarkDoneRef.current = true;
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setServerUnread(0);
    // Same as the button: no ids means "all", including notifications older
    // than the loaded page.
    fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    })
      .then(() => {
        window.dispatchEvent(new Event("inkwell-nav-refresh"));
      })
      .catch(() => {});
  }, [autoMarkRead, initialNotifications, serverUnreadCount]);

  // New notifications arrive while the page is open: the shared nav poll
  // fetches them once and broadcasts them. Prepend any we don't have yet, and
  // pick up state changes (e.g. read elsewhere) on ones we do.
  const [freshIds, setFreshIds] = useState<Set<string>>(() => new Set());
  const notificationsRef = useRef(notifications);
  useEffect(() => {
    notificationsRef.current = notifications;
  }, [notifications]);
  useEffect(() => {
    const onArrived = (e: Event) => {
      const detail = (e as CustomEvent<NotificationsArrivedDetail>).detail;
      if (!detail?.latest?.length) return;
      const known = new Set(notificationsRef.current.map((n) => n.id));
      const added = detail.latest.filter((n) => !known.has(n.id));
      if (added.length === 0) return;
      const addedIds = new Set(added.map((n) => n.id));
      setNotifications((prev) => [...added, ...prev.filter((n) => !addedIds.has(n.id))]);
      setFreshIds((ids) => new Set([...ids, ...addedIds]));
      setServerUnread((v) => v + added.filter((n) => !n.read).length);
    };
    window.addEventListener(NOTIFICATIONS_ARRIVED_EVENT, onArrived);
    return () => window.removeEventListener(NOTIFICATIONS_ARRIVED_EVENT, onArrived);
  }, []);

  // Merge fetched notifications into the list, newest first, no repeats.
  const mergeIn = useCallback((more: Notification[]) => {
    setNotifications((prev) => {
      const known = new Set(prev.map((n) => n.id));
      const added = more.filter((n) => !known.has(n.id));
      if (added.length === 0) return prev;
      return [...prev, ...added].sort(
        (a, b) => new Date(b.inserted_at).getTime() - new Date(a.inserted_at).getTime()
      );
    });
  }, []);

  async function loadMore(kind: "older" | "unread") {
    setLoadingMore(kind);
    setLoadError(false);
    try {
      const res = await fetch(
        kind === "older" ? `/api/notifications?page=${page + 1}` : "/api/notifications?unread=1",
        { cache: "no-store" }
      );
      if (!res.ok) throw new Error();
      const json = (await res.json()) as { data?: Notification[]; meta?: { has_more?: boolean } };
      mergeIn(json.data ?? []);
      if (kind === "older") {
        setPage((p) => p + 1);
        setHasMore(!!json.meta?.has_more);
      }
    } catch {
      setLoadError(true);
    } finally {
      setLoadingMore(null);
    }
  }

  const markOneRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    // Keep the server-side total in step so the header count and the "Mark all
    // read" button don't linger after the last visible unread is cleared.
    setServerUnread((v) => Math.max(0, v - 1));
  }, []);

  function handleRowClick(n: Notification) {
    if (!n.read) {
      markOneRead(n.id);
      markAsReadOnServer([n.id]).then(() => router.refresh());
    }
    const href = getNotificationHref(n);
    if (href) {
      // Only links off Inkwell (a remote profile or post) open a new tab. A
      // fediverse reply used to open the replier's profile there instead of
      // the conversation on Inkwell.
      if (/^https?:\/\//.test(href)) {
        window.open(href, "_blank", "noopener,noreferrer");
      } else {
        router.push(href);
      }
    }
  }

  function handleFollowAction(notificationId: string) {
    markOneRead(notificationId);
    markAsReadOnServer([notificationId]).then(() => router.refresh());
  }

  async function handleMarkAllRead() {
    setMarkingAll(true);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setServerUnread(0);

    try {
      // Send no ids so the server marks EVERY unread notification. Sending the
      // loaded page's ids left anything older still unread, which is what
      // pinned the badge.
      await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      window.dispatchEvent(new Event("inkwell-nav-refresh"));
      router.refresh();
    } finally {
      setMarkingAll(false);
    }
  }

  function handleMarkOneReadOnly(id: string) {
    markOneRead(id);
    markAsReadOnServer([id]).then(() => router.refresh());
  }

  // Takes one notification off the list for good. It goes at once; if the
  // server refuses, it comes back where it was with a note.
  async function handleRemove(n: Notification) {
    const before = notifications;
    setRemoveError(false);
    setNotifications((prev) => prev.filter((x) => x.id !== n.id));
    if (!n.read) setServerUnread((v) => Math.max(0, v - 1));
    try {
      const res = await fetch(`/api/notifications/${encodeURIComponent(n.id)}`, { method: "DELETE" });
      // 404 means it was already gone, which is what was asked for.
      if (!res.ok && res.status !== 404) throw new Error("remove failed");
      if (!n.read) window.dispatchEvent(new Event("inkwell-nav-refresh"));
      router.refresh();
    } catch {
      setNotifications(before);
      if (!n.read) setServerUnread((v) => v + 1);
      setRemoveError(true);
    }
  }

  return (
    <>
      {/* Header */}
      <div className="flex items-end justify-between mb-8">
        <div>
          <h1
            className="text-2xl font-semibold tracking-tight"
            style={{ fontFamily: "var(--font-lora, Georgia, serif)" }}
          >
            Notifications
          </h1>
          {unreadCount > 0 && (
            <p className="text-sm mt-1" style={{ color: "var(--muted)" }}>
              {unreadCount} unread
            </p>
          )}
        </div>
        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllRead}
            disabled={markingAll}
            className="text-xs font-medium hover:underline disabled:opacity-50 pb-0.5"
            style={{ color: "var(--accent)" }}
          >
            {markingAll ? "Marking..." : "Mark all read"}
          </button>
        )}
      </div>

      {/* The badge counts every unread notification, but only the newest
          page is loaded: say so and offer to bring the older ones in. */}
      {serverUnread > loadedUnread && (
        <div
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3 mb-6 text-sm"
          style={{ borderColor: "var(--border)", background: "var(--accent-light)" }}
        >
          <span>
            {serverUnread - loadedUnread === 1
              ? "1 unread notification is further back."
              : `${serverUnread - loadedUnread} unread notifications are further back.`}
          </span>
          <button
            type="button"
            onClick={() => loadMore("unread")}
            disabled={loadingMore !== null}
            className="font-medium hover:underline disabled:opacity-50"
            style={{ color: "var(--accent)" }}
          >
            {loadingMore === "unread" ? "Finding…" : serverUnread - loadedUnread === 1 ? "Show it" : "Show them"}
          </button>
        </div>
      )}

      {removeError && (
        <p className="text-sm mb-4" role="alert" style={{ color: "var(--danger)" }}>
          That notification couldn&rsquo;t be removed. Try again in a moment.
        </p>
      )}

      {/* Empty state */}
      {notifications.length === 0 ? (
        <div
          className="rounded-2xl border p-16 text-center"
          style={{
            borderColor: "var(--border)",
            background: "var(--surface)",
          }}
        >
          <svg
            width="40"
            height="40"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="mx-auto mb-4"
            style={{ color: "var(--muted)", opacity: 0.4 }}
            aria-hidden="true"
          >
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
          <p
            className="text-lg font-semibold mb-2"
            style={{ fontFamily: "var(--font-lora, Georgia, serif)" }}
          >
            Nothing here yet
          </p>
          <p
            className="text-sm max-w-xs mx-auto"
            style={{ color: "var(--muted)" }}
          >
            When pen pals interact with your journal, updates will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {groups.map((group) => (
            <div key={group.label}>
              <h2
                className="text-xs font-semibold uppercase tracking-wider mb-3 px-1"
                style={{ color: "var(--muted)" }}
              >
                {group.label}
              </h2>
              <div
                className="rounded-2xl border overflow-hidden"
                style={{
                  borderColor: "var(--border)",
                  background: "var(--surface)",
                }}
              >
                {group.items.map((n, i) => {
                  const actor = getActorInfo(n);
                  const entryHref = getEntryHref(n);
                  const isClickable = !!getNotificationHref(n);
                  // Show accept/reject only while the request is still waiting
                  // (even if read — auto-mark-read setting shouldn't hide action buttons).
                  // A declined or withdrawn request has no follow_pending.
                  const isPendingFollowRequest =
                    n.type === "follow_request" && !!n.actor && !!n.follow_pending;

                  return (
                    <div
                      key={n.id}
                      role={isClickable ? "button" : undefined}
                      tabIndex={isClickable ? 0 : undefined}
                      onClick={() => {
                        if (!isPendingFollowRequest) handleRowClick(n);
                      }}
                      onKeyDown={(e) => {
                        if (
                          (e.key === "Enter" || e.key === " ") &&
                          !isPendingFollowRequest
                        ) {
                          e.preventDefault();
                          handleRowClick(n);
                        }
                      }}
                      className={`flex items-start gap-2 sm:gap-3 px-3 sm:px-5 py-3 sm:py-4 transition-colors ${
                        i < group.items.length - 1 ? "border-b" : ""
                      } ${isClickable && !isPendingFollowRequest ? "cursor-pointer hover:brightness-95" : ""}${freshIds.has(n.id) ? " notification-row-fresh" : ""}`}
                      style={{
                        borderColor: "var(--border)",
                        background: n.read ? undefined : "var(--accent-light)",
                      }}
                    >
                      {/* Avatar */}
                      {actor.href ? (
                        <a
                          href={actor.href}
                          className="flex-shrink-0"
                          onClick={(e) => e.stopPropagation()}
                          {...(actor.isRemote
                            ? { target: "_blank", rel: "noopener noreferrer" }
                            : {})}
                        >
                          <Avatar
                            url={actor.avatarUrl}
                            name={actor.displayName}
                            size={36}
                          />
                        </a>
                      ) : (
                        <div
                          className="w-9 h-9 rounded-full flex-shrink-0"
                          style={{ background: "var(--surface-hover)" }}
                        />
                      )}

                      <div className="flex-1 min-w-0">
                        <p className="text-sm flex items-center gap-1.5 flex-wrap">
                          <NotificationIcon type={n.type} data={n.data} />
                          {actor.href ? (
                            <a
                              href={actor.href}
                              className="font-medium hover:underline"
                              onClick={(e) => e.stopPropagation()}
                              {...(actor.isRemote
                                ? {
                                    target: "_blank",
                                    rel: "noopener noreferrer",
                                  }
                                : {})}
                            >
                              {actor.displayName}
                            </a>
                          ) : (
                            <span className="font-medium">
                              {actor.displayName}
                            </span>
                          )}
                          {actor.handle && (
                            <span
                              className="text-xs px-1.5 py-0.5 rounded-full border"
                              style={{
                                borderColor: "var(--border)",
                                color: "var(--muted)",
                                fontSize: "0.6rem",
                              }}
                            >
                              {actor.handle}
                            </span>
                          )}
                          <span style={{ color: "var(--muted)" }}>
                            {notificationText(n)}
                          </span>
                        </p>

                        {/* Entry link — suppressed for report and warning notifications so
                            the reported/warned entry title doesn't look like the admin's or user's own content */}
                        {entryHref && n.entry && n.type !== "report" && n.type !== "warning" && (
                          <a
                            href={entryHref}
                            onClick={(e) => e.stopPropagation()}
                            className="text-xs mt-1 inline-block hover:underline truncate max-w-[200px] sm:max-w-[300px]"
                            style={{ color: "var(--accent)" }}
                          >
                            {n.entry.title ||
                              (n.entry.kind === "sticky" && n.entry.excerpt
                                ? `“${n.entry.excerpt.length > 60 ? `${n.entry.excerpt.slice(0, 59)}…` : n.entry.excerpt}”`
                                : "Untitled entry")}{" "}
                            {"\u2192"}
                          </a>
                        )}
                        {/* Circle discussion link */}
                        {!!n.data?.circle_name &&
                          (n.type === "circle_response" ||
                            n.type === "circle_mention" ||
                            n.type === "circle_new_member" ||
                            n.type === "circle_prompt" ||
                            n.type === "circle_prompt_response" ||
                            n.type === "circle_owner") && (
                            <a
                              href={
                                n.data?.discussion_id
                                  ? `/circles/${String(n.data?.circle_slug)}/${String(n.data.discussion_id)}`
                                  : `/circles/${String(n.data?.circle_slug)}`
                              }
                              onClick={(e) => e.stopPropagation()}
                              className="text-xs mt-1 inline-block hover:underline truncate max-w-[200px] sm:max-w-[300px]"
                              style={{ color: "#b8860b" }}
                            >
                              {String(n.data?.circle_name)} {"\u2192"}
                            </a>
                          )}
                        {/* Feedback post link */}
                        {!!n.data?.post_title &&
                          (n.type === "feedback_status_change" ||
                            n.type === "feedback_comment" ||
                            n.type === "feedback_vote" ||
                            n.type === "feedback_mention") && (
                            <a
                              href={`/roadmap/${n.data.post_id}`}
                              onClick={(e) => e.stopPropagation()}
                              className="text-xs mt-1 inline-block hover:underline truncate max-w-[200px] sm:max-w-[300px]"
                              style={{ color: "var(--accent)" }}
                            >
                              {String(n.data.post_title)} {"\u2192"}
                            </a>
                          )}

                        {/* A stamp's note: the back of the postcard, for the writer only. */}
                        {n.type === "stamp" && typeof n.data?.note === "string" && n.data.note.trim() !== "" && (
                          <blockquote className="stamp-note stamp-note-small">{String(n.data.note)}</blockquote>
                        )}

                        {/* Fediverse mention — show the message itself, since
                            a direct message can't be opened anywhere else. */}
                        {n.type === "fediverse_mention" &&
                          !!n.data?.content_preview && (
                            <>
                              <p
                                className="text-xs mt-1 italic whitespace-pre-line"
                                style={{ color: "var(--muted)" }}
                              >
                                {"\u201C"}{decodeEntities(String(n.data.content_preview))}{"\u201D"}
                              </p>
                              {n.data?.public === false && (
                                <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>
                                  Sent privately &mdash; it can only be opened on{" "}
                                  {(n.data?.remote_actor as { domain?: string } | undefined)?.domain ?? "their server"}.
                                </p>
                              )}
                            </>
                          )}

                        {/* Answer a public mention here, as a footnote that
                            threads under their post. Private ones can only be
                            answered on their server. */}
                        {n.type === "fediverse_mention" && n.data?.public === true && !!n.data?.post_url && (
                          <MentionReplyButton notificationId={n.id} onOpen={() => markOneRead(n.id)} />
                        )}

                        <p
                          className="text-xs mt-0.5"
                          style={{ color: "var(--muted)" }}
                          suppressHydrationWarning
                        >
                          {timeAgo(n.inserted_at)}
                        </p>

                        {/* Follow request actions — pending requests only */}
                        {isPendingFollowRequest && (
                          <AcceptRejectInline
                            username={n.actor!.username}
                            notificationId={n.id}
                            onAction={handleFollowAction}
                          />
                        )}
                        {/* Already-accepted follow request */}
                        {n.type === "follow_request" && n.follow_accepted && (
                          <span
                            className="inline-flex items-center gap-1 text-xs font-medium mt-2 px-3 py-1 rounded-full"
                            style={{ background: "var(--accent-light)", color: "var(--accent)" }}
                          >
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12" /></svg>
                            Pen pals
                          </span>
                        )}

                        {/* Fediverse follow-back button */}
                        {n.type === "fediverse_follow" &&
                          n.remote_actor?.ap_id && (
                            <div className="flex flex-wrap items-center gap-2">
                              <FediverseFollowBackButton
                                apId={n.remote_actor.ap_id}
                                isFollowingBack={n.remote_actor.is_following_back}
                              />
                              {n.remote_actor.id && (
                                <BlockFediverseFollowerButton
                                  remoteActorId={n.remote_actor.id}
                                  handle={`@${n.remote_actor.username}@${n.remote_actor.domain}`}
                                  bot={!!n.remote_actor.bot}
                                />
                              )}
                            </div>
                          )}
                      </div>

                      <div className="flex items-center gap-1 flex-shrink-0 -mr-1.5">
                        {/* Unread dot */}
                        {!n.read && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMarkOneReadOnly(n.id);
                            }}
                            onKeyDown={(e) => e.stopPropagation()}
                            className="flex-shrink-0 group relative p-1.5"
                            title="Mark as read"
                            aria-label="Mark as read"
                          >
                            <div
                              className="w-2.5 h-2.5 rounded-full transition-transform group-hover:scale-125"
                              style={{ background: "var(--accent)" }}
                            />
                          </button>
                        )}
                        {/* Remove. A request still waiting has to be answered instead. */}
                        {!isPendingFollowRequest && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemove(n);
                            }}
                            onKeyDown={(e) => e.stopPropagation()}
                            className="notification-remove"
                            title="Remove this notification"
                            aria-label="Remove this notification"
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                              <path d="M6 6l12 12M18 6L6 18" />
                            </svg>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
          {(hasMore || loadError) && (
            <div className="text-center pt-2">
              {loadError && (
                <p className="text-sm mb-2" style={{ color: "var(--danger)" }}>
                  Couldn&rsquo;t load them. Try again.
                </p>
              )}
              {hasMore && (
                <button
                  type="button"
                  onClick={() => loadMore("older")}
                  disabled={loadingMore !== null}
                  className="text-sm font-medium px-4 py-2 rounded-full border hover:underline disabled:opacity-50"
                  style={{ borderColor: "var(--border)", color: "var(--accent)" }}
                >
                  {loadingMore === "older" ? "Loading…" : "Load older notifications"}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </>
  );
}
