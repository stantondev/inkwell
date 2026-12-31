import type { CSSProperties, ReactNode } from "react";

import { AvatarWithFrame } from "@/components/avatar-with-frame";
import { getSite } from "@/lib/site";
import { columnTracks, homeBlocks, type ProfileBlock, type ProfileHome, type ProfileSection } from "@/lib/profile-home";
import { LOOK_STYLES, SCENE_ANCHOR, lookInfo, pairedHalves, type LookId } from "@/lib/page-looks";
import { FediverseHandle } from "../fediverse-handle";
import { InlineStatusEditor } from "../inline-status-editor";
import { ProfileActions, ProfileBadges, ProfileCounts, type ProfileCardProps } from "../profile-card";
import type { ProfileContext } from "../profile-layout";
import type { ProfileFrameProps } from "../profile-frame";
import { SocialLinks, escapeHtml } from "../profile-widgets";
import { LookScene } from "./look-scene";

/**
 * A profile page wearing a Look (lib/page-looks.ts): the same blocks in the
 * same order, with the profile card brought to the top under the scene, and
 * small cards side by side on phones. The markup is the same for every Look;
 * looks.css tells them apart.
 */

/** The page's own styling, set aside for the Look's. Nothing here is saved. */
export function dressed<T extends { ctx: ProfileContext; frame: ProfileFrameProps }>(page: T, look: LookId | null): T {
  if (!look) return page;
  const styles = LOOK_STYLES;
  return {
    ...page,
    ctx: { ...page.ctx, look, styles, card: { ...page.ctx.card, styles, look, hasCustomBackground: false } },
    frame: { ...page.frame, look, styles, hasCustomBackground: false, fontFamily: undefined, customCssStyles: null },
  };
}

/**
 * Stickers can sit on the scene as well as on cards. It isn't a block of the
 * writer's page, so it has a name of its own (allowed by Inkwell.ProfileHome).
 * Placed by % of the picture, which keeps its shape on every screen, so a
 * sticker on the teapot stays on the teapot.
 */
export const SCENE: ProfileBlock = { id: SCENE_ANCHOR, type: "profile_card", config: {} };

/** What the 1999 desktop's icons open: the first of each that's on the page. */
export interface LookLinks {
  guestbook?: boolean;
  music?: string;
  photo?: string;
}

/** The scene, then who this is. `wrap` puts stickers on each. */
export function LookHeader(p: ProfileCardProps & { look: LookId; links?: LookLinks; profileHref?: string; card?: ProfileBlock; wrap?: (b: ProfileBlock, drawn: ReactNode) => ReactNode }) {
  const { profile, look } = p;
  const wrap = p.card && p.wrap ? p.wrap : (_: ProfileBlock, drawn: ReactNode) => drawn;
  return (
    <header className="lk-head">
      <div className="lk-scene-at">
        {wrap(SCENE, <LookScene scene={lookInfo(look).scene} name={profile.display_name || p.username} username={p.username} />)}
      </div>
      {!p.exportView && (
        <nav className="lk-icons" aria-label="On this page">
          <a href={`${p.profileHref ?? `/${p.username}`}?journal=1`}><i style={icon("journal")} />Journal</a>
          {p.links?.guestbook && <a href="#guestbook"><i style={icon("letters")} />Guestbook</a>}
          {p.links?.music && <a href={`#lk-${p.links.music}`}><i style={icon("music")} />Music</a>}
          {p.links?.photo && <a href={`#lk-${p.links.photo}`}><i style={icon("photos")} />Photos</a>}
        </nav>
      )}
      <div className="lk-me-at">{wrap(p.card ?? SCENE, <LookCard {...p} />)}</div>
    </header>
  );
}

function LookCard(p: ProfileCardProps) {
  const { profile, isOwnProfile } = p;
  const styles = LOOK_STYLES;
  const plainBio = (profile.bio_html || profile.bio || "").replace(/<[^>]+>/g, " ").trim();
  const long = plainBio.length > 110 || /<(img|h\d|ul|ol|blockquote)/i.test(profile.bio_html ?? "");

  return (
    <div className="lk-me lk-card" data-long={long || undefined}>
      <span className="lk-av">
        <AvatarWithFrame url={profile.avatar_url} name={profile.display_name} size={82} frame={profile.avatar_frame} animation={profile.avatar_animation} subscriptionTier={profile.subscription_tier} />
      </span>
      <div className="lk-who">
        <h1 className="lk-name" style={{ "--n": longestWord(profile.display_name) } as CSSProperties}>{profile.display_name}</h1>
        <p className="lk-at">
          @{profile.username}
          {profile.pronouns && <span> · {profile.pronouns}</span>}
        </p>
        <ProfileBadges profile={profile} styles={styles} />
      </div>
      <div className="lk-about">
        {isOwnProfile ? (
          <InlineStatusEditor initialStatus={profile.profile_status ?? null} mutedColor={styles.muted} accentColor={styles.accent} />
        ) : (
          profile.profile_status && <p className="lk-status">&ldquo;{profile.profile_status}&rdquo;</p>
        )}
        {plainBio !== "" && (
          <div className="prose-bio" dangerouslySetInnerHTML={{ __html: profile.bio_html || `<p>${escapeHtml(profile.bio || "")}</p>` }} />
        )}
        {!p.exportView && <div className="lk-actions"><ProfileActions {...p} styles={styles} /></div>}
        <ProfileCounts {...p} styles={styles} />
        <div className="lk-meta">
          <FediverseHandle username={profile.username} mutedColor={styles.muted} accentColor={styles.accent} />
          {profile.social_links && Object.keys(profile.social_links).length > 0 && <SocialLinks links={profile.social_links} styles={styles} />}
        </div>
      </div>
    </div>
  );
}

const longestWord = (name: string) => Math.max(1, ...name.split(/[\s-]+/).map((w) => w.length + 0.5));

const icon = (name: string): CSSProperties => ({ backgroundImage: `url(/looks/icon-${name}.webp?v=1)` });

/** The dashed line you'd cut along (Photocopied zine). */
export function LookCut() {
  return (
    <div className="lk-cut" aria-hidden="true">
      <svg width="34" height="24" viewBox="0 0 34 24">
        <g fill="none" stroke="currentColor" strokeWidth="2.6"><circle cx="6" cy="5.5" r="4" /><circle cx="6" cy="18.5" r="4" /></g>
        <path d="M9.5 7.5L33 17.5l-3 1.5L15 13.5l-6 4-1.5-2.5 5-3-5-3z" fill="currentColor" />
        <path d="M9.5 16.5L33 6.5 30 5 15 10.5z" fill="currentColor" />
      </svg>
    </div>
  );
}

const INK = [
  ["M2 12C60 4 96 18 150 11c26-4 30-13 18-13s-14 18 8 16c50-5 104 2 162-4", "M4 19C150 8 300 29 452 18c36-3 64-9 61-21-3-10-27-8-26 5 1 13 31 19 68 16 172-12 380 8 641-4"],
  ["M2 9c80 8 150-4 230 2 30 2 36 11 24 11s-10-17 8-16c26 2 50 5 74 1", "M4 15c190 14 380-6 556 4 44 2 71-7 69-18-2-10-25-9-25 3 0 12 27 17 59 15 31-2 57-9 55-19-2-10-24-9-24 3 0 12 29 16 63 14 140-8 280 6 439-3"],
  ["M2 12c90-9 200 8 336-2", "M4 18c260-15 560 14 1192-4"],
];

/**
 * A line of ink that draws itself between the parts of the page (Fresh page).
 * Drawn twice, for phones and for wider pages: one line stretched to fit both
 * would flatten its loops.
 */
export function LookInk({ n }: { n: number }) {
  const [phone, wide] = INK[n % INK.length];
  return (
    <div className="lk-ink" aria-hidden="true">
      <svg viewBox="0 0 340 22" preserveAspectRatio="none"><path vectorEffect="non-scaling-stroke" d={phone} /></svg>
      <svg viewBox="0 0 1200 34" preserveAspectRatio="none"><path vectorEffect="non-scaling-stroke" d={wide} /></svg>
    </div>
  );
}

/** The bar along the bottom of the Home computer, with the reader's own time on it. */
export function LookTaskbar() {
  return (
    <div className="lk-task">
      <a href={getSite().url}>
        <svg width="14" height="18" viewBox="0 0 14 18" shapeRendering="crispEdges" aria-hidden="true">
          <path d="M3 0h8v2h1v3h1v3h-1v3h-2v3H8v4H6v-4H4v-3H2V8H1V5h1V2h1z" fill="currentColor" />
        </svg>
        {getSite().name}
      </a>
      <span data-look-clock aria-hidden="true" suppressHydrationWarning />
    </div>
  );
}

/**
 * One row of the page. On phones its cards run in reading order, two to a
 * line where both are small; from the container's 48rem up it's the writer's
 * own columns.
 */
export function LookRow({ section, draw }: { section: ProfileSection; draw: (b: ProfileBlock) => ReactNode }) {
  const { columns } = section;
  const paired = pairedHalves(columns.flatMap((c) => c.blocks));
  const tracks = columnTracks(columns);
  const kind = section.style === "flow" ? "flow" : columns.length > 1 ? "cols" : "one";
  return (
    <div
      className="lk-row"
      data-kind={kind}
      data-section={section.id}
      style={{ "--cols-md": tracks.md, "--cols-lg": tracks.lg, "--cols-xl": tracks.xl } as CSSProperties}
    >
      {columns.map((c) => (
        <div key={c.id} className="lk-col">
          {c.blocks.map((b) => (
            <div key={b.id} id={`lk-${b.id}`} className="lk-cell" data-block={b.type} data-half={paired.has(b.id) || undefined}>
              {draw(b)}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

/** A plain divider: a Look brings its own way of parting the page. */
const plainRule = (b: ProfileBlock) => b.type === "divider" && (!b.config.style || b.config.style === "line");

/**
 * The rows a Look draws: only what shows, without empty columns and rows, and
 * without the profile card, which LookHeader draws on top.
 */
export function rowsBelowCard(home: ProfileHome, shown: (b: ProfileBlock) => boolean): { card: ProfileBlock | null; rows: ProfileSection[] } {
  const card = homeBlocks(home).find((b) => b.type === "profile_card") ?? null;
  const rows = home.sections
    .map((s) => ({
      ...s,
      columns: s.columns
        .map((c) => ({ ...c, blocks: c.blocks.filter((b) => b.type !== "profile_card" && shown(b) && !plainRule(b)) }))
        .filter((c) => c.blocks.length > 0),
    }))
    .filter((s) => s.columns.length > 0);
  return { card, rows };
}
