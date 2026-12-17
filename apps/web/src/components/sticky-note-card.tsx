import Link from "next/link";
import { AvatarWithFrame } from "@/components/avatar";
import { ContentWarning } from "@/components/content-warning";
import { EntryContent } from "@/components/entry-content";
import { StampDisplay } from "@/components/stamp-display";
import { StickyClickArea } from "@/components/sticky-click-area";
import { StickyPhoto } from "@/components/sticky-photo";
import type { JournalEntry } from "@/components/journal-entry-card";
import { stickyTilt } from "@/lib/stickies";

function timeAgo(isoString: string): string {
  const diff = Date.now() - new Date(isoString).getTime();
  const mins = Math.max(0, Math.floor(diff / 60_000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(isoString).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

/**
 * Exact timestamp for the hover tooltip.
 *
 * Locale AND time zone are pinned. `toLocaleString()` with neither renders in
 * the *server's* zone during SSR (Fly runs UTC) and in the *reader's* zone on
 * the client, which is a text mismatch React can't reconcile — it throws away
 * the server HTML for the entire page and re-renders it (error #418). Same
 * reason every other date here passes an explicit timeZone.
 */
function exactTime(isoString: string): string {
  const formatted = new Date(isoString).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  });
  return `${formatted} UTC`;
}

interface StickyNoteCardProps {
  entry: JournalEntry;
  /** Footer actions (ink, stamp, comments…) — feed cards pass FeedCardActions. */
  actions?: React.ReactNode;
  translatedBody?: string | null;
  /** The viewer wrote this sticky: shows "Expand into an entry". */
  isOwn?: boolean;
  /** Arrived since the reader last opened their Feed. */
  isNew?: boolean;
  /** Count a read when this note has been on screen a while (FeedReadCounter) */
  readId?: string;
  /** "feed" (default), "board" (profile corkboard: smaller, no actions), "page" (the sticky's own page). */
  variant?: "feed" | "board" | "page";
}

/**
 * A Sticky: a short post drawn as a sticky note stuck into the journal.
 * No title. The paper color is the writer's choice, and it can carry one
 * photo (the entry's cover image), shown as a small print here and in full on
 * the sticky's own page.
 */
export function StickyNoteCard({ entry, actions, translatedBody, isOwn = false, isNew = false, readId, variant = "feed" }: StickyNoteCardProps) {
  const href = `/${entry.author.username}/${entry.slug ?? entry.id}`;
  const color = entry.sticky_color || "yellow";
  const expanded = entry.expanded_into;
  const html = translatedBody || entry.body_html || "";
  const hasWords = html.replace(/<[^>]+>/g, "").trim().length > 0;

  const className = `sticky-note sticky-note--${color} sticky-note--${variant}`;
  const style = { "--sticky-tilt": `${stickyTilt(entry.id)}deg` } as React.CSSProperties;
  const label = `Sticky by ${entry.author.display_name}`;

  const content = (
    <>
      <span className="sticky-note-tape" aria-hidden="true" />

      <div className="sticky-note-inner">
        {variant !== "board" && (
          <div className="sticky-note-stamps">
            <StampDisplay entryId={entry.id} stamps={entry.stamps} marks={entry.stamp_marks} size="sm" />
          </div>
        )}

        {variant === "board" && (
          <div className="sticky-note-byline sticky-note-byline--board">
            <Link href={href} className="sticky-note-time" title={exactTime(entry.published_at)}>
              <time dateTime={entry.published_at} suppressHydrationWarning>{timeAgo(entry.published_at)}</time>
            </Link>
          </div>
        )}

        {variant === "feed" && (
          <div className="sticky-note-byline">
            <Link href={`/${entry.author.username}`} data-calling-card={entry.author.username} className="sticky-note-author">
              <AvatarWithFrame
                url={entry.author.avatar_url}
                name={entry.author.display_name}
                size={24}
                frame={entry.author.avatar_frame}
                animation={entry.author.avatar_animation}
                subscriptionTier={entry.author.subscription_tier}
              />
              <span className="sticky-note-name">{entry.author.display_name}</span>
            </Link>
            {isNew && <span className="feed-new-tag">New</span>}
            <Link href={href} className="sticky-note-time" title={exactTime(entry.published_at)}>
              <time dateTime={entry.published_at} suppressHydrationWarning>{timeAgo(entry.published_at)}</time>
            </Link>
          </div>
        )}

        <ContentWarning isSensitive={!!entry.is_sensitive} contentWarning={entry.content_warning} compact>
          <div className="sticky-note-content">
            {entry.cover_image_id && (
              <StickyPhoto
                stickyId={entry.id}
                imageId={entry.cover_image_id}
                alt={entry.cover_image_alt}
                variant={variant}
                solo={!hasWords}
              />
            )}
            {hasWords && <EntryContent html={html} entryId={entry.id} className="sticky-note-body" />}
          </div>
        </ContentWarning>

        {(expanded || (isOwn && variant !== "board")) && (
          <div className="sticky-note-links">
            {expanded ? (
              <Link href={`/${expanded.username}/${expanded.slug}`} className="sticky-note-link">
                Grew into <em>{expanded.title || "an entry"}</em> &rarr;
              </Link>
            ) : (
              <Link href={`/editor?from_sticky=${entry.id}`} className="sticky-note-link">
                Expand into an entry &rarr;
              </Link>
            )}
          </div>
        )}
      </div>

      {variant === "feed" && actions && <div className="sticky-note-actions">{actions}</div>}
    </>
  );

  // On its own page there's nowhere to go; elsewhere the whole note opens it.
  if (variant === "page") {
    return (
      <article className={className} data-read-entry={readId} style={style} aria-label={label}>
        {content}
      </article>
    );
  }

  return (
    <StickyClickArea href={href} className={className} style={style} readId={readId} label={label}>
      {content}
    </StickyClickArea>
  );
}
