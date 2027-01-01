import { EntryContent } from "@/components/entry-content";
import { StickyPhoto } from "@/components/sticky-photo";
import type { ExportEntry } from "@/lib/site-export/collect";
import { stickyTilt } from "@/lib/stickies";
import type { ProfileStyles } from "./profile-types";

/**
 * Every sticky, for the page exported as a website: the corkboard
 * (profile-corkboard.tsx) without what needs scripts. Same notes, all of them
 * up at once. The date is the real one ("3d ago" would be wrong tomorrow) and
 * its link stretches over the note (EXPORT_CSS in lib/site-export/build.ts),
 * so the whole note opens its page. One with a content warning shows only the
 * warning here; its page opens the rest.
 */
export function ExportStickyBoard({ stickies, username, styles }: { stickies: ExportEntry[]; username: string; styles: ProfileStyles }) {
  if (stickies.length === 0) return null;
  return (
    <section className="profile-corkboard export-stickies mb-8" aria-label="Stickies">
      <h2 className="text-sm font-medium uppercase tracking-widest mb-3" style={{ color: styles.muted }}>
        Stickies
      </h2>
      <div className="sticky-board">
        {stickies.map((s) => (
          <ExportSticky key={s.id} sticky={s} username={username} />
        ))}
      </div>
    </section>
  );
}

function ExportSticky({ sticky: s, username }: { sticky: ExportEntry; username: string }) {
  const hasWords = s.body_html.replace(/<[^>]+>/g, "").trim().length > 0;
  return (
    <article
      className={`sticky-note sticky-note--${s.sticky_color || "yellow"} sticky-note--board sticky-note--clickable`}
      style={{ "--sticky-tilt": `${stickyTilt(s.id)}deg` } as React.CSSProperties}
    >
      <span className="sticky-note-tape" aria-hidden="true" />
      <div className="sticky-note-inner">
        <div className="sticky-note-byline sticky-note-byline--board">
          <a href={`/${username}/${s.slug}`} className="sticky-note-time">
            <time dateTime={s.published_at}>
              {new Date(s.published_at).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" })}
            </time>
          </a>
        </div>
        {s.is_sensitive ? (
          <div className="content-warning-overlay content-warning-compact">
            <div className="content-warning-inner">
              <span className="content-warning-label">Content Warning</span>
              {s.content_warning && <span className="content-warning-text">{s.content_warning}</span>}
            </div>
          </div>
        ) : (
          <div className="sticky-note-content">
            {s.cover_image_id && (
              <StickyPhoto stickyId={s.id} imageId={s.cover_image_id} alt={s.cover_image_alt} variant="board" solo={!hasWords} />
            )}
            {hasWords && <EntryContent html={s.body_html} entryId={s.id} className="sticky-note-body" />}
          </div>
        )}
        {s.expanded_into && (
          <div className="sticky-note-links">
            <a href={`/${s.expanded_into.username}/${s.expanded_into.slug}`} className="sticky-note-link">
              Grew into <em>{s.expanded_into.title || "an entry"}</em> &rarr;
            </a>
          </div>
        )}
      </div>
    </article>
  );
}
