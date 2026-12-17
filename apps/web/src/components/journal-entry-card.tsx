import Link from "next/link";
import { QuoteUnavailable } from "@/components/quote-unavailable";
import { LocalDate, FULL_DATE } from "@/components/local-date";
import { Avatar, AvatarWithFrame } from "@/components/avatar";
import { ContentWarning } from "@/components/content-warning";
import { EntryContent } from "@/components/entry-content";
import { MusicPlayer } from "@/components/music-player";
import type { MusicMetadata } from "@/lib/music";
import { StampDisplay } from "@/components/stamp-display";
import type { StampMark } from "@/components/stamp-config";
import { JournalPage } from "@/components/journal-page";
import { getCategoryLabel, getCategorySlug } from "@/lib/categories";
import { getMusicLabel, songFrom } from "@/lib/music";
import { decodeEntities } from "@/lib/decode-entities";
import { readingMinutes } from "@/lib/reading-time";
import { StickyNoteCard } from "@/components/sticky-note-card";
import { ArchiveSeal } from "./archive-postmark";
import { MoodIcon } from "./mood-icon";

export interface JournalEntry {
  id: string;
  title: string | null;
  body_html: string;
  mood: string | null;
  mood_key?: string | null;
  /** The writer's mood icon style ("classic" or "ink"). */
  mood_theme?: string | null;
  location?: string | null;
  /** The userpic the writer chose for this entry (instead of their avatar). */
  userpic?: { id: string; keyword: string; url: string } | null;
  music: string | null;
  music_metadata?: MusicMetadata | null;
  tags: string[];
  privacy: string;
  comment_count?: number;
  stamps?: string[];
  my_stamp?: string | null;
  /** The newest stamps on the entry, as impressions (newest first). */
  stamp_marks?: StampMark[];
  stamp_count?: number;
  bookmarked?: boolean;
  published_at: string;
  slug: string;
  word_count?: number;
  excerpt?: string | null;
  cover_image_id?: string | null;
  cover_image_alt?: string | null;
  category?: string | null;
  series?: {
    id: string;
    title: string;
    slug: string;
    username: string;
    series_order: number;
  } | null;
  ink_count?: number;
  reprint_count?: number;
  margin_note_count?: number;
  boosts_count?: number;
  my_ink?: boolean;
  my_reprint?: boolean;
  /** Quoted/reprinted entry data — full post content for inline rendering */
  /** Set with no `quoted_entry` when this reader can't see the quoted post */
  quoted_entry_id?: string | null;
  quoted_entry?: {
    id: string;
    type: "local" | "remote";
    title: string | null;
    body_html: string | null;
    excerpt: string | null;
    slug?: string | null;
    url?: string | null;
    cover_image_id?: string | null;
    published_at: string;
    word_count?: number | null;
    ink_count?: number;
    reprint_count?: number;
    category?: string | null;
    tags?: string[];
    mood?: string | null;
    music?: string | null;
    author: {
      username: string;
      display_name: string;
      avatar_url: string | null;
      avatar_frame?: string | null;
      avatar_animation?: string | null;
      subscription_tier?: string | null;
      ink_donor_status?: string | null;
    founding_member_number?: number | null;
      domain?: string;
    };
  } | null;
  sensitive?: boolean;
  content_warning?: string | null;
  is_sensitive?: boolean;
  is_paywalled?: boolean;
  is_paid?: boolean;
  /** "local" (default), "remote" for federated entries, or "reprint" for reprinted entries */
  source?: "local" | "remote" | "reprint";
  /** The entry's creation source — e.g., "email" for Post by Email */
  entry_source?: string | null;
  /** Imported posts: where they first lived, and whether they wear the archive postmark */
  imported_from?: string | null;
  archive_mark?: boolean;
  /** Reprinter info — present when source is "reprint" */
  reprinter?: {
    id: string;
    username: string;
    display_name: string;
    avatar_url: string | null;
    avatar_frame?: string | null;
    avatar_animation?: string | null;
    subscription_tier?: string | null;
  };
  /** When the reprint was made */
  reprinted_at?: string;
  /** Original URL for remote entries */
  url?: string;
  /** "entry" (journal entry) or "sticky" (short post drawn as a sticky note) */
  kind?: "entry" | "sticky";
  sticky_color?: string | null;
  /** For a sticky: the published entry its writer expanded it into */
  expanded_into?: { slug: string; title: string | null; username: string } | null;
  /** For an entry: the sticky it was expanded from */
  source_sticky_id?: string | null;
  /** The circle this entry was posted in */
  circle?: { id: string; name: string; slug: string } | null;
  /** The writer's first entry (published in the last 30 days) */
  first_entry?: boolean;
  /** In the Feed because it's a new writer's first entry, not because you follow them */
  newcomer?: boolean;
  author: {
    id?: string;
    username: string;
    display_name: string;
    avatar_url: string | null;
    /** Domain of the remote instance (e.g. "mastodon.social") */
    domain?: string;
    /** URL to the remote user's profile */
    profile_url?: string;
    avatar_frame?: string | null;
    avatar_animation?: string | null;
    subscription_tier?: string;
    ink_donor_status?: string | null;
    founding_member_number?: number | null;
  };
}

/** Extract the first image src from HTML body content */
function extractFirstImage(html: string): string | null {
  if (!html) return null;
  const match = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  return match ? match[1] : null;
}

function timeAgo(isoString: string): string {
  const diff = Date.now() - new Date(isoString).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 60) return `${days}d ago`;
  // Old posts (imports from 2004) read "21y ago", not "7659d ago".
  if (days < 365) return `${Math.floor(days / 30)}mo ago`;
  return `${Math.floor(days / 365)}y ago`;
}

interface JournalEntryCardProps {
  entry: JournalEntry;
  /** Optional custom footer actions (replaces default static footer) */
  actions?: React.ReactNode;
  /** Translated body HTML — when set, replaces the original body content */
  translatedBody?: string | null;
  /** Translated title — when set, replaces the original title */
  translatedTitle?: string | null;
  /** Book mode: full content display without clamping, for horizontal book layout */
  bookMode?: boolean;
  /** The viewer wrote this entry (stickies show "Expand into an entry") */
  isOwn?: boolean;
  /** Arrived since the reader last opened their Feed */
  isNew?: boolean;
  /** Count a read when this card has been on screen a while (FeedReadCounter) */
  readId?: string;
}

export function JournalEntryCard({ entry, actions, translatedBody, translatedTitle, bookMode = false, isOwn = false, isNew = false, readId }: JournalEntryCardProps) {
  if (entry.kind === "sticky") {
    return <StickyNoteCard entry={entry} actions={actions} translatedBody={translatedBody} isOwn={isOwn} isNew={isNew} readId={readId} />;
  }

  const isRemote = entry.source === "remote";
  const isReprint = entry.source === "reprint";
  const href = isRemote
    ? `/fediverse/${entry.id}`
    : `/${entry.author.username}/${entry.slug ?? entry.id}`;
  const externalUrl = isRemote ? entry.url : null;
  const authorHref = isRemote
    ? (entry.author.profile_url ?? "#")
    : `/${entry.author.username}`;
  const ago = timeAgo(entry.published_at);

  const readingMins = entry.word_count && entry.word_count > 0
    ? readingMinutes(entry.word_count)
    : null;

  // Compact mode for short fediverse posts (no title, short body)
  const isCompact = isRemote && !entry.title && entry.body_html && entry.body_html.replace(/<[^>]+>/g, "").length < 280;

  return (
    <JournalPage
      corner={!bookMode}
      edge={!bookMode}
      bookPage={bookMode}
      readId={readId}
      className={`flex flex-col${isRemote && !bookMode ? " journal-page-fediverse" : ""}${isCompact ? " fediverse-compact" : ""}`}
    >
      {/* Reprint attribution header */}
      {isReprint && entry.reprinter && (
        <div className="reprint-attribution">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="17 1 21 5 17 9" />
            <path d="M3 11V9a4 4 0 0 1 4-4h14" />
            <polyline points="7 23 3 19 7 15" />
            <path d="M21 13v2a4 4 0 0 1-4 4H3" />
          </svg>
          <a href={`/${entry.reprinter.username}`} data-calling-card={entry.reprinter.username} className="reprint-attribution-name">
            {entry.reprinter.display_name || entry.reprinter.username}
          </a>
          <span>reprinted</span>
        </div>
      )}

      {/* Top section */}
      <div className={`${bookMode ? "p-4 sm:p-5 lg:p-6 journal-book-entry-body" : isCompact ? "p-3 sm:p-4" : "p-4 sm:p-5 lg:p-6"} flex flex-col relative${bookMode ? " flex-1 min-h-0" : " flex-1"}`}>
        {/* Stamps — top-right corner like an ink stamp pressed on paper */}
        <div className="absolute top-3 right-3 lg:top-5 lg:right-5 z-[2]">
          <StampDisplay entryId={entry.id} stamps={entry.stamps} marks={entry.stamp_marks} size="md" />
        </div>

        {isNew && isCompact && <span className="feed-new-tag self-start mb-2">New</span>}

        {/* Date — compact fediverse posts use inline relative time */}
        {!isCompact && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-4 pr-20 sm:pr-28">
            {isNew && <span className="feed-new-tag">New</span>}
            {entry.newcomer ? (
              <span className="feed-first-tag" title="This writer is new to Inkwell. Their first entry shows in everyone's Feed for a week.">
                New to Inkwell
              </span>
            ) : entry.first_entry && (
              <span className="feed-first-tag" title="The first entry this writer has published on Inkwell. Say hello?">
                First entry
              </span>
            )}
            <time
              className="block text-xs tracking-wide uppercase"
              style={{
                color: "var(--muted)",
                fontFamily: "var(--font-lora, Georgia, serif)",
                letterSpacing: "0.06em",
              }}
              dateTime={entry.published_at}
            >
              <LocalDate iso={entry.published_at} options={FULL_DATE} asTime={false} />
            </time>
            {entry.archive_mark && entry.imported_from && (
              <ArchiveSeal origin={entry.imported_from} publishedAt={entry.published_at} uid={`card-${entry.id}`} />
            )}
            {entry.circle && (
              <Link href={`/circles/${entry.circle.slug}`} className="entry-circle-label">
                ◎ in {entry.circle.name}
                {entry.privacy === "circle" ? " · members only" : ""}
              </Link>
            )}
          </div>
        )}

        {/* Title — hidden on feed cards for quote reprints (the quoted post speaks for itself) */}
        {entry.title && !entry.quoted_entry && (
          <h2
            className="text-2xl font-bold mb-4 leading-snug pr-20 sm:pr-28"
            style={{ fontFamily: "var(--font-lora, Georgia, serif)" }}
          >
            {isRemote ? (
              <a href={href} target="_blank" rel="noopener noreferrer" className="hover:underline">
                {translatedTitle || entry.title}
              </a>
            ) : (
              <Link href={href} className="hover:underline">
                {translatedTitle || entry.title}
              </Link>
            )}
            {(entry.is_paywalled || entry.is_paid) && (
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="inline-block ml-2 align-middle"
                style={{ color: "var(--muted)", verticalAlign: "middle" }}
                aria-label="Paid subscribers only"
              >
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
            )}
          </h2>
        )}

        {/* Author row */}
        <div className="flex items-center gap-3 mb-3">
          {isRemote ? (
            <div className="flex items-center gap-2 flex-nowrap min-w-0">
              <a
                href={authorHref}
              data-calling-card={isRemote ? `${entry.author.username}@${entry.author.domain}` : entry.author.username}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 group"
              >
                <Avatar
                  url={entry.author.avatar_url}
                  name={entry.author.display_name}
                  size={28}
                />
                <div className="flex flex-col leading-tight min-w-0">
                  <span className="text-sm font-medium group-hover:underline truncate">
                    {entry.author.display_name}
                  </span>
                  <span className="text-xs truncate" style={{ color: "var(--muted)" }}>
                    @{entry.author.username}@{entry.author.domain} &middot;{" "}
                    <span suppressHydrationWarning>{ago}</span>
                  </span>
                </div>
              </a>
              {/* Fediverse instance pill */}
              {entry.author.domain && (
                <span
                  className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full shrink-0 max-w-[140px]"
                  style={{
                    background: "var(--fediverse-accent-light)",
                    color: "var(--fediverse-accent, #569e85)",
                    border: "1px solid var(--fediverse-accent-border)",
                  }}
                >
                  <svg className="shrink-0" width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="10" /><path d="M2 12h20" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                  </svg>
                  <span className="truncate">{entry.author.domain}</span>
                </span>
              )}
            </div>
          ) : (
            <Link
              href={authorHref}
              data-calling-card={isRemote ? `${entry.author.username}@${entry.author.domain}` : entry.author.username}
              className="flex items-center gap-2 group"
            >
              <AvatarWithFrame
                url={entry.userpic?.url ?? entry.author.avatar_url}
                name={entry.author.display_name}
                size={28}
                frame={entry.author.avatar_frame}
                animation={entry.author.avatar_animation}
                subscriptionTier={entry.author.subscription_tier}
              />
              <div className="flex flex-col leading-tight">
                <span className="text-sm font-medium group-hover:underline">
                  {entry.author.display_name}
                  {entry.author.founding_member_number ? (
                    <span className="ml-1 inline-flex items-center rounded-full px-1.5 py-0 text-[10px] font-medium align-middle"
                      style={{ background: "var(--accent)", color: "var(--background)" }}
                      title={`Founding Member #${entry.author.founding_member_number}`}>
                      Founding
                    </span>
                  ) : entry.author.subscription_tier === "plus" && (
                    <span className="ml-1 inline-flex items-center rounded-full px-1.5 py-0 text-[10px] font-medium align-middle"
                      style={{ background: "var(--accent)", color: "var(--background)" }}>
                      Plus
                    </span>
                  )}
                  {entry.author.ink_donor_status === "active" && (
                    <span className="ml-1 inline-flex items-center gap-0.5 rounded-full px-1.5 py-0 text-[10px] font-medium align-middle"
                      style={{ background: "var(--ink-deep, #2d4a8a)", color: "#fff", opacity: 0.9 }}>
                      <svg width="6" height="8" viewBox="0 0 10 12" fill="currentColor" aria-hidden="true">
                        <path d="M5 0C5 0 0 5.5 0 8a5 5 0 0 0 10 0C10 5.5 5 0 5 0Z" />
                      </svg>
                      Donor
                    </span>
                  )}
                </span>
                <span className="text-xs" style={{ color: "var(--muted)" }}>
                  @{entry.author.username} &middot;{" "}
                  <span suppressHydrationWarning>{ago}</span>
                </span>
              </div>
            </Link>
          )}
        </div>

        {/* Entry meta — editorial byline strip */}
        {(readingMins || entry.category || entry.series || entry.mood || entry.music) && (
          <MetaStrip
            readingMins={readingMins}
            entry={entry}
          />
        )}

        {/* Sensitive content wrapper — hides body/cover/music/tags behind CW */}
        <ContentWarning isSensitive={!!entry.is_sensitive} contentWarning={entry.content_warning} compact>
          {/* Cover image */}
          {entry.cover_image_id && (
            <div className="w-full overflow-hidden rounded-lg mb-4" style={{ maxHeight: bookMode ? "min(500px, 50vh)" : "min(280px, 45vw)" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/images/${entry.cover_image_id}`}
                alt={entry.cover_image_alt ?? ""}
                className="w-full object-cover"
                style={{ maxHeight: bookMode ? "min(500px, 50vh)" : "min(280px, 45vw)" }}
                loading="lazy"
              />
            </div>
          )}

          {/* Body content — book mode shows full content, card mode uses excerpt/clamp */}
          {bookMode && !isCompact ? (
            /* Book mode: full body, no clamping */
            <div>
              <EntryContent
                html={translatedBody || entry.body_html}
                entryId={entry.id}
                className="prose-entry"
              />
              <div className="mt-4">
                {isRemote ? (
                  <Link href={href}
                    className="inline-block text-sm font-medium hover:underline"
                    style={{ color: "var(--accent)", fontFamily: "var(--font-lora, Georgia, serif)", fontStyle: "italic" }}>
                    Read full post &rarr;
                  </Link>
                ) : (
                  <Link href={href}
                    className="inline-block text-sm font-medium hover:underline"
                    style={{ color: "var(--accent)", fontFamily: "var(--font-lora, Georgia, serif)", fontStyle: "italic" }}>
                    Open full entry &rarr;
                  </Link>
                )}
              </div>
            </div>
          ) : isCompact ? (
            <div>
              <EntryContent
                html={translatedBody || entry.body_html}
                entryId={entry.id}
                className="prose-entry text-sm leading-relaxed"
              />
            </div>
          ) : translatedBody ? (
            <div>
              <div className="journal-body-clamp">
                <EntryContent
                  html={translatedBody}
                  entryId={entry.id}
                  className="prose-entry text-sm leading-relaxed"
                />
              </div>
              <Link
                href={href}
                className="inline-block mt-3 text-sm font-medium hover:underline"
                style={{ color: "var(--accent)" }}
              >
                Continue reading &rarr;
              </Link>
            </div>
          ) : entry.excerpt ? (
            <div>
              {/* Preview image extracted from body (when no cover image) */}
              {!entry.cover_image_id && (() => {
                const previewSrc = extractFirstImage(entry.body_html);
                return previewSrc ? (
                  <div className="w-full overflow-hidden rounded-lg mb-4" style={{ maxHeight: "min(200px, 35vw)" }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previewSrc}
                      alt=""
                      className="w-full object-cover"
                      style={{ maxHeight: "min(200px, 35vw)" }}
                      loading="lazy"
                    />
                  </div>
                ) : null;
              })()}
              <p
                className="text-sm leading-relaxed line-clamp-8"
                style={{ color: "var(--foreground)", opacity: 0.85 }}
              >
                {decodeEntities(entry.excerpt)}
              </p>
              <Link
                href={href}
                className="inline-block mt-3 text-sm font-medium hover:underline"
                style={{ color: "var(--accent)" }}
              >
                Continue reading &rarr;
              </Link>
            </div>
          ) : (
            <div>
              <div className="journal-body-clamp">
                <EntryContent
                  html={entry.body_html}
                  entryId={entry.id}
                  className="prose-entry text-sm leading-relaxed"
                />
              </div>
              <Link
                href={href}
                className="inline-block mt-3 text-sm font-medium hover:underline"
                style={{ color: "var(--accent)" }}
              >
                Continue reading &rarr;
              </Link>
            </div>
          )}

          {/* Quoted entry preview card (for reprints) */}
          {entry.quoted_entry && (
            <QuotedEntryCard quoted={entry.quoted_entry} />
          )}
          {!entry.quoted_entry && entry.quoted_entry_id && <QuoteUnavailable />}

          {/* Music embed */}
          <MusicPlayer music={entry.music} metadata={entry.music_metadata} />

          {/* Tags */}
          {entry.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-5">
              {entry.tags.map((tag) => (
                <Link
                  key={tag}
                  href={`/tag/${encodeURIComponent(tag)}`}
                  className="text-xs px-2 py-0.5 rounded-full border transition-colors hover:border-accent"
                  style={{
                    borderColor: "var(--border)",
                    color: "var(--muted)",
                  }}
                >
                  #{tag}
                </Link>
              ))}
            </div>
          )}
        </ContentWarning>
      </div>

      {/* Footer — either custom actions or static default */}
      {actions ?? (
        <div
          className={`flex items-center justify-between ${bookMode ? "px-5 lg:px-6" : isCompact ? "px-3 sm:px-4" : "px-4 sm:px-5 lg:px-6"} py-2.5 border-t`}
          style={{ borderColor: "var(--border)" }}
        >
          {isRemote && !bookMode && externalUrl ? (
            <a
              href={externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="fediverse-view-link flex items-center gap-1.5 text-xs font-medium transition-colors hover:underline"
              style={{ color: "var(--fediverse-accent, #569e85)" }}
            >
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10" /><path d="M2 12h20" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
              </svg>
              {entry.author.domain ? `View on ${entry.author.domain}` : "View original"} &rarr;
            </a>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-4">
            {/* Reprints (on fediverse posts, Inkwell reprints + fediverse boosts) */}
            {(entry.reprint_count ?? 0) > 0 && (
              <span className="flex items-center gap-1 text-sm" style={{ color: "var(--muted)" }} title="Reprints and boosts">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ opacity: 0.6 }}>
                  <path d="M17 1l4 4-4 4" /><path d="M3 11V9a4 4 0 0 1 4-4h14" /><path d="M7 23l-4-4 4-4" /><path d="M21 13v2a4 4 0 0 1-4 4H3" />
                </svg>
                {entry.reprint_count}
              </span>
            )}
            {/* Ink/favorites count */}
            <span className="flex items-center gap-1 text-sm" style={{ color: "var(--muted)" }}>
              <svg width="13" height="15" viewBox="0 0 16 20" fill="currentColor" aria-hidden="true" style={{ opacity: 0.6 }}>
                <path d="M8 1C8 1 1 8.5 1 12.5a7 7 0 0 0 14 0C15 8.5 8 1 8 1Z" />
              </svg>
              {entry.ink_count ?? 0}
            </span>
            {/* Comment count */}
            <Link
              href={`${href}#comments`}
              className="flex items-center gap-1 text-sm"
              style={{ color: "var(--muted)" }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ opacity: 0.6 }}>
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
              {entry.comment_count ?? 0}
            </Link>
            {/* Marginalia count — pen nib icon */}
            {(entry.margin_note_count ?? 0) > 0 && (
              <Link
                href={href}
                className="flex items-center gap-1 text-sm"
                style={{ color: "var(--muted)" }}
                title={`${entry.margin_note_count} marginalia`}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ opacity: 0.6 }}>
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                </svg>
                {entry.margin_note_count}
              </Link>
            )}
          </div>
        </div>
      )}
    </JournalPage>
  );
}

function QuotedEntryCard({ quoted }: { quoted: NonNullable<JournalEntry["quoted_entry"]> }) {
  const href = quoted.type === "remote"
    ? (quoted.url || "#")
    : `/${quoted.author.username}/${quoted.slug}`;
  const isExternal = quoted.type === "remote";

  const avatarSrc = quoted.author.avatar_url?.startsWith("data:")
    ? `/api/avatars/${quoted.author.username}`
    : quoted.author.avatar_url;

  const readingTime = quoted.word_count ? readingMinutes(quoted.word_count) : null;

  return (
    <div className="reprint-quoted-post" style={{ marginTop: "0.75rem" }}>
      {/* Author row with link to original */}
      <div className="reprint-quoted-header">
        <div className="reprint-quoted-author">
          {avatarSrc && (
            <img src={avatarSrc} alt="" className="reprint-quoted-avatar" />
          )}
          <div className="reprint-quoted-author-info">
            <span className="reprint-quoted-author-name">
              {quoted.author.display_name}
            </span>
            <span className="reprint-quoted-author-handle">
              @{quoted.author.username}{quoted.author.domain ? `@${quoted.author.domain}` : ""}
            </span>
          </div>
          {quoted.type === "remote" && (
            <span style={{ marginLeft: "auto", fontSize: "0.75rem", opacity: 0.6 }}>🌐</span>
          )}
        </div>
      </div>

      {/* Cover image — full width */}
      {quoted.cover_image_id && (
        <img
          src={`/api/images/${quoted.cover_image_id}`}
          alt=""
          className="reprint-quoted-cover"
        />
      )}

      {/* Title */}
      {quoted.title && (
        <h3 className="reprint-quoted-title">
          {isExternal ? (
            <a href={href} target="_blank" rel="noopener noreferrer">{quoted.title}</a>
          ) : (
            <Link href={href}>{quoted.title}</Link>
          )}
        </h3>
      )}

      {/* Full body content — renders same as a normal entry */}
      {quoted.body_html && (
        <div
          className="prose-entry reprint-quoted-body"
          dangerouslySetInnerHTML={{ __html: quoted.body_html }}
        />
      )}

      {/* Tags */}
      {quoted.tags && quoted.tags.length > 0 && (
        <div className="reprint-quoted-tags">
          {quoted.tags.map((tag) => (
            <Link key={tag} href={`/tag/${encodeURIComponent(tag)}`} className="reprint-quoted-tag">
              #{tag}
            </Link>
          ))}
        </div>
      )}

      {/* Footer — reading time + link to original */}
      <div className="reprint-quoted-footer">
        {readingTime && <span>{readingTime} min read</span>}
        {quoted.category && (
          <span style={{ textTransform: "capitalize" }}>{quoted.category.replace(/_/g, " ")}</span>
        )}
        <span style={{ marginLeft: "auto" }}>
          {isExternal ? (
            <a href={href} target="_blank" rel="noopener noreferrer" className="reprint-quoted-link">
              View original →
            </a>
          ) : (
            <Link href={href} className="reprint-quoted-link">
              Open full entry →
            </Link>
          )}
        </span>
      </div>
    </div>
  );
}

function MetaStrip({
  readingMins,
  entry,
}: {
  readingMins: number | null;
  entry: JournalEntry;
}) {
  const items: React.ReactNode[] = [];

  if (readingMins) {
    items.push(
      <span key="read" className="entry-meta-item">
        {readingMins} min read
      </span>
    );
  }

  if (entry.category) {
    items.push(
      <Link
        key="cat"
        href={`/category/${getCategorySlug(entry.category)}`}
        className="entry-meta-item entry-meta-link"
        style={{ color: "var(--accent)" }}
      >
        {getCategoryLabel(entry.category)}
      </Link>
    );
  }

  if (entry.series) {
    items.push(
      <Link
        key="series"
        href={`/${entry.series.username}/series/${entry.series.slug}`}
        className="entry-meta-item entry-meta-link"
      >
        Part {entry.series.series_order} of{" "}
        <em>{entry.series.title}</em>
      </Link>
    );
  }

  if (entry.mood) {
    items.push(
      <span key="mood" className="entry-meta-item inline-flex items-center gap-1">
        <MoodIcon moodKey={entry.mood_key} mood={entry.mood} theme={entry.mood_theme} size={18} />
        {entry.mood}
      </span>
    );
  }

  // A song from ListenBrainz/MusicBrainz already shows as a card on the entry.
  if (entry.music && !songFrom(entry.music, entry.music_metadata)) {
    items.push(
      <span key="music" className="entry-meta-item entry-meta-music">
        ♪ {getMusicLabel(entry.music, entry.music_metadata)}
      </span>
    );
  }

  return (
    <div
      className="entry-meta-strip flex flex-wrap items-center gap-y-0.5 mb-4"
      style={{ color: "var(--muted)" }}
    >
      {items.map((item, i) => (
        <span key={i} className="inline-flex items-center">
          {i > 0 && (
            <span className="entry-meta-dot" aria-hidden="true">
              &middot;
            </span>
          )}
          {item}
        </span>
      ))}
    </div>
  );
}
