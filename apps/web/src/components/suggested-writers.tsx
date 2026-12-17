"use client";

// Writers worth following, with a Follow button on each: the empty Feed and
// "Writers to meet" on the cover of Explore. The list comes from /api/explore/writers
// (people who've written lately; the viewer, people they follow, spam-limited
// and link-farm accounts left out). Following sends a pen pal request; their
// public entries reach your Feed right away. Signed out, Follow goes to
// sign-up with that writer first in line.

import { useEffect, useState } from "react";
import Link from "next/link";
import { AvatarWithFrame } from "@/components/avatar-with-frame";

export interface SuggestedWriter {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  avatar_frame?: string | null;
  avatar_animation?: string | null;
  subscription_tier?: string;
  bio: string | null;
  entry_count: number;
  ink_count: number;
}

type RequestState = "sending" | "requested" | "accepted" | "failed";

export function SuggestedWriters({
  limit = 6,
  initial,
  layout = "grid",
  signedIn = true,
}: {
  limit?: number;
  /** Rendered by the server; skips the fetch. */
  initial?: SuggestedWriter[];
  /** "grid": cards two across (empty Feed); "rows": compact rows of
   *  picture, name and Follow (the cover of Explore). */
  layout?: "grid" | "rows";
  signedIn?: boolean;
}) {
  const [writers, setWriters] = useState<SuggestedWriter[] | null>(initial ? initial.slice(0, limit) : null);
  const [requests, setRequests] = useState<Record<string, RequestState>>({});
  // Why a request was refused (RequestGate), e.g. a new account without a bio.
  const [notice, setNotice] = useState<{ message: string; code: string } | null>(null);

  useEffect(() => {
    if (initial) return;
    fetch(`/api/explore/writers?limit=${limit}`)
      .then((r) => (r.ok ? r.json() : { data: [] }))
      .then((d) => setWriters((d.data ?? []).slice(0, limit)))
      .catch(() => setWriters([]));
  }, [limit, initial]);

  async function request(w: SuggestedWriter) {
    if (requests[w.id] && requests[w.id] !== "failed") return;
    setRequests((p) => ({ ...p, [w.id]: "sending" }));
    try {
      const res = await fetch(`/api/follow/${w.username}`, { method: "POST" });
      const body = await res.json().catch(() => ({}));
      if (!res.ok && typeof body.error === "string") setNotice({ message: body.error, code: body.code ?? "" });
      setRequests((p) => ({
        ...p,
        [w.id]: !res.ok ? "failed" : body.status === "accepted" ? "accepted" : "requested",
      }));
    } catch {
      setRequests((p) => ({ ...p, [w.id]: "failed" }));
    }
  }

  if (writers === null) {
    return <p className="text-sm text-center py-6" style={{ color: "var(--muted)" }}>Finding writers…</p>;
  }
  if (writers.length === 0) return null;

  function followButton(w: SuggestedWriter, className = "writer-follow") {
    if (!signedIn) {
      return (
        <a href={`/get-started?follow=${encodeURIComponent(w.username)}`} className={className}>
          Follow
        </a>
      );
    }
    const state = requests[w.id];
    const done = state === "requested" || state === "accepted";
    return (
      <button
        type="button"
        onClick={() => request(w)}
        disabled={done || state === "sending"}
        className={`${className}${done ? " is-done" : ""}`}
      >
        {state === "sending" ? "Following…"
          : state === "accepted" ? "Pen pals ✓"
          : state === "requested" ? "Following ✓"
          : state === "failed" ? "Try again"
          : "Follow"}
      </button>
    );
  }

  const noticeEl = notice ? (
    <p role="alert" className="text-xs mb-2" style={{ color: "var(--danger)" }}>
      {notice.message}
      {notice.code === "bio_required" && (
        <>
          {" "}
          <a href="/settings/profile" className="underline" style={{ color: "var(--accent)" }}>Edit your profile</a>
        </>
      )}
    </p>
  ) : null;

  if (layout === "rows") {
    return (
      <>
      {noticeEl}
      <ul className="writer-rows">
        {writers.map((w) => {
          const name = w.display_name || w.username;
          return (
            <li key={w.id} className="writer-row">
              <Link href={`/${w.username}`} data-calling-card={w.username} className="writer-row-link">
                <AvatarWithFrame
                  url={w.avatar_url}
                  name={name}
                  size={32}
                  frame={w.avatar_frame}
                  animation={w.avatar_animation}
                  subscriptionTier={w.subscription_tier}
                />
                <span className="writer-row-text">
                  <span className="writer-row-name">{name}</span>
                  <span className="writer-row-meta">
                    @{w.username}
                    {w.entry_count > 0 && <> · {w.entry_count} {w.entry_count === 1 ? "entry" : "entries"}</>}
                  </span>
                </span>
              </Link>
              {followButton(w, "writer-row-follow")}
            </li>
          );
        })}
      </ul>
      </>
    );
  }

  return (
    <>
    {noticeEl}
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {writers.map((w) => {
        const name = w.display_name || w.username;
        return (
          <div
            key={w.id}
            className="flex items-start gap-3 rounded-xl border p-3 text-left"
            style={{ borderColor: "var(--border)", background: "var(--background)" }}
          >
            <Link href={`/${w.username}`} data-calling-card={w.username} className="flex-shrink-0">
              <AvatarWithFrame
                url={w.avatar_url}
                name={name}
                size={44}
                frame={w.avatar_frame}
                animation={w.avatar_animation}
                subscriptionTier={w.subscription_tier}
              />
            </Link>
            <div className="min-w-0 flex-1">
              <Link href={`/${w.username}`} data-calling-card={w.username} className="block text-sm font-semibold truncate hover:underline">
                {name}
              </Link>
              <p className="text-xs truncate" style={{ color: "var(--muted)" }}>
                @{w.username}
                {w.entry_count > 0 && <> · {w.entry_count} {w.entry_count === 1 ? "entry" : "entries"}</>}
              </p>
              {w.bio && (
                <p className="text-xs mt-1 line-clamp-2" style={{ color: "var(--muted)" }}>{w.bio}</p>
              )}
              <div className="mt-2">{followButton(w)}</div>
            </div>
          </div>
        );
      })}
    </div>
    </>
  );
}
