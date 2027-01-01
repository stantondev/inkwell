import { Fragment, memo, type ReactNode } from "react";

import { ChartCard, type BirthChartCard } from "@/components/astro/chart-card";
import { ProfileMusicWidget } from "@/components/profile-music-widget";
import { ProfileListening } from "@/components/profile-listening";
import type { JournalEntry } from "@/components/journal-entry-card";
import { columnTracks, type ProfileBlock, type ProfileColumn, type ProfileHome, type ProfileSection, type ProfileSticker, type StickerGiver } from "@/lib/profile-home";
import Link from "next/link";
import { StickerHost, visibleStickers } from "./sticker-layer";
import type { ProfileFilters } from "./profile-search-bar";
import { Guestbook, type GuestbookEntry } from "./guestbook";
import { ExportEntries } from "./export-entry-list";
import type { ExportEntry } from "@/lib/site-export/collect";
import { ProfileSubscribeWidget } from "./profile-subscribe-widget";
import { ProfileCorkboard } from "./profile-corkboard";
import { ProfileEntries } from "./profile-entries";
import { ProfileSearchFilter } from "./profile-search-filter";
import { ProfileCard, type ProfileCardProps } from "./profile-card";
import { LookCut, LookHeader, LookInk, LookRow, rowsBelowCard } from "./looks/look-page";
import { LOOK_STICKER_ACCENT, SCENE_ANCHOR, type LookId } from "@/lib/page-looks";
import {
  CountdownWidget,
  FancyDivider,
  LinksWidget,
  NoteWidget,
  NowWidget,
  PhotoWidget,
  QuoteWidget,
  homeBlockFilled,
} from "./home-widgets";
import {
  CustomHtmlWidget,
  PinnedEntries,
  RssWidget,
  SeriesWidget,
  SupportWidget,
  TagCloud,
  TopFriends,
  WidgetColumns,
  supportShown,
} from "./profile-widgets";
import type {
  EntryDisplayMode,
  ProfileEntry,
  ProfileSeriesItem,
  ProfileStyles,
  ProfileUser,
  TopFriendSlot,
} from "./profile-types";

/** Everything a profile's blocks draw from, gathered once by the page. */
export interface ProfileContext {
  profile: ProfileUser;
  username: string;
  styles: ProfileStyles;
  /** The Look the page wears (lib/page-looks.ts), set by `dressed`. */
  look?: LookId | null;
  isPlus: boolean;
  isOwnProfile: boolean;
  isLoggedIn: boolean;
  viewerUsername?: string;
  card: ProfileCardProps;
  topFriends: TopFriendSlot[];
  /** Pen pals who gave the stickers on this page. */
  stickerGivers?: StickerGiver[];
  /** The signs this writer shows this visitor from their birth chart, if any. */
  chartCard?: BirthChartCard | null;
  /**
   * Drawing the page for "Download as a website" (app/api/me/site-export):
   * no buttons that need Inkwell, every sticky and entry listed, the guestbook
   * drawn without scripts.
   */
  exportView?: { entries: ProfileEntry[]; stickies: ExportEntry[]; guestbook: GuestbookEntry[] };
  seriesList: ProfileSeriesItem[];
  pinnedEntries: ProfileEntry[];
  customHtml: { bodyHtml: string; scopedStyles?: string | null } | null;
  scopeId: string;
  /** The writer's page: /username, or / on their own domain. */
  profileHref: string;
  /** Showing the whole journal on its own (?journal=1 or an archive link). */
  journalView: boolean;
  entries: {
    /** Only the latest few, with a link to the rest (null: all, with pages). */
    limit: number | null;
    displayMode: EntryDisplayMode;
    perPage: number;
    initial: ProfileEntry[];
    total: number;
    filteredTotal: number;
    years: number[];
    months: { year: number; month: number; count: number }[];
    tags: { tag: string; count: number }[];
    categories: { category: string; count: number }[];
    filters: ProfileFilters;
    page: number;
    stickies: JournalEntry[];
    stickyTotal: number;
  };
}

/**
 * Whether a block has anything to show this visitor. Decided up front so a
 * section whose blocks are all empty leaves no gap behind.
 */
export function blockVisible(block: ProfileBlock, ctx: ProfileContext): boolean {
  const { profile } = ctx;
  switch (block.type) {
    case "profile_card":
    case "entries":
    case "divider":
    case "rss":
    case "guestbook":
      return true;
    case "tags":
      return ctx.entries.tags.length > 0;
    case "pinned":
      return ctx.pinnedEntries.length > 0;
    case "top_pals":
      return ctx.topFriends.length > 0 || ctx.isOwnProfile;
    case "series":
      return ctx.seriesList.length > 0;
    case "music":
      if (ctx.exportView) return ctx.isPlus && !!profile.profile_music;
      return (ctx.isPlus && !!profile.profile_music) || !!profile.shows_listening;
    case "support":
      return supportShown(profile);
    case "newsletter":
      return !!profile.newsletter_enabled && !ctx.exportView;
    case "custom_html":
      return !!ctx.customHtml?.bodyHtml;
    case "chart":
      // Only what the writer chose to show this visitor; left out of downloaded sites.
      return !!ctx.chartCard && !ctx.exportView;
    case "note":
    case "photo":
    case "quote":
    case "now":
    case "countdown":
    case "links":
      return homeBlockFilled(block);
    default:
      return false;
  }
}

/** How far the latest-entries shelf may grow to meet a taller column beside it. */
const FILL_MAX = 30;

function EntriesBlock({ ctx }: { ctx: ProfileContext }) {
  const { entries: e, styles, username, profile } = ctx;
  const hasFilterMeta = e.years.length > 0 || e.tags.length > 0 || e.categories.length > 0;
  const name = profile.display_name || username;

  // The corkboard belongs to the page, not to one way of listing entries, so
  // both versions below draw it. (The shelf left it out until 2027-01-01.)
  // The downloaded website has its own, without scripts: ExportStickyBoard.
  const corkboard = (
    <ProfileCorkboard
      username={username}
      displayName={name}
      initialStickies={e.stickies}
      total={e.stickyTotal}
      isOwnProfile={ctx.isOwnProfile}
      mutedColor={styles.muted}
    />
  );

  // A shelf of the latest few, ending with the way to the rest.
  if (e.limit) {
    return (
      <section className="min-w-0">
        {corkboard}
        <h2 className="text-sm font-medium uppercase tracking-widest mb-4" style={{ color: styles.muted }}>
          Latest entries
        </h2>
        <ProfileEntries
          username={username}
          displayMode={e.displayMode}
          initialEntries={e.initial.slice(0, e.limit)}
          totalCount={Math.min(e.total, e.limit)}
          styles={styles}
          perPage={e.limit}
          fillBeside={Math.min(e.total, FILL_MAX)}
        />
        {e.total > e.limit && (
          <p className="mt-4 text-right">
            <a href={`${ctx.profileHref}?journal=1`} className="text-sm font-medium hover:underline" style={{ color: styles.accent }}>
              See all {e.total.toLocaleString("en-US")} entries <span aria-hidden="true">→</span>
            </a>
          </p>
        )}
      </section>
    );
  }

  return (
    <section className="min-w-0">
      {ctx.journalView && (
        <p className="mb-4">
          <a href={ctx.profileHref} className="text-sm hover:underline" style={{ color: styles.accent }}>
            <span aria-hidden="true">←</span> Back to {name}&apos;s page
          </a>
        </p>
      )}
      {corkboard}
      <h2 className="text-sm font-medium uppercase tracking-widest mb-4" style={{ color: styles.muted }}>
        Journal entries
      </h2>
      {hasFilterMeta && e.total > 3 ? (
        <ProfileSearchFilter
          username={username}
          displayMode={e.displayMode}
          initialEntries={e.initial}
          totalCount={e.total}
          styles={styles}
          entryYears={e.years}
          entryMonths={e.months}
          entryTags={e.tags}
          entryCategories={e.categories}
          perPage={e.perPage}
          initialFilters={e.filters}
          initialPage={e.page}
          initialFilteredTotal={e.filteredTotal}
        />
      ) : (
        <ProfileEntries
          username={username}
          displayMode={e.displayMode}
          initialEntries={e.initial}
          totalCount={e.total}
          styles={styles}
          perPage={e.perPage}
        />
      )}
    </section>
  );
}

/** One block of the page. Every block type is drawn here and only here. */
export function ProfileBlockView({ block, ctx, className }: { block: ProfileBlock; ctx: ProfileContext; className?: string }) {
  const { profile, styles, username } = ctx;

  switch (block.type) {
    case "profile_card":
      return ctx.look ? <LookHeader {...ctx.card} look={ctx.look} /> : <ProfileCard {...ctx.card} />;
    case "entries":
      return ctx.exportView ? (
        <ExportEntries entries={ctx.exportView.entries} stickies={ctx.exportView.stickies} username={username} styles={styles} />
      ) : (
        <EntriesBlock ctx={ctx} />
      );
    case "divider":
      return block.config.style && block.config.style !== "line" ? (
        <FancyDivider style={block.config.style} className={className} />
      ) : (
        <div className={`profile-section-divider ${className ?? ""}`} />
      );
    case "note":
      return <NoteWidget block={block} styles={styles} displayName={profile.display_name || username} />;
    case "photo":
      return <PhotoWidget block={block} styles={styles} />;
    case "quote":
      return <QuoteWidget block={block} styles={styles} />;
    case "now":
      return <NowWidget block={block} styles={styles} />;
    case "chart":
      return ctx.chartCard ? <ChartCard card={ctx.chartCard} own={ctx.isOwnProfile} /> : null;
    case "countdown":
      return <CountdownWidget block={block} styles={styles} />;
    case "links":
      return <LinksWidget block={block} styles={styles} />;
    case "pinned":
      return <PinnedEntries entries={ctx.pinnedEntries} username={username} styles={styles} />;
    case "top_pals":
      return <TopFriends friends={ctx.topFriends} isOwnProfile={ctx.isOwnProfile} styles={styles} />;
    case "tags":
      return <TagCloud tags={ctx.entries.tags} styles={styles} />;
    case "series":
      return <SeriesWidget series={ctx.seriesList} username={username} styles={styles} />;
    case "music": {
      // The song picked in Customize (Plus).
      const song = ctx.isPlus && profile.profile_music ? (
        <ProfileMusicWidget
          music={profile.profile_music}
          surfaceStyle={styles.surface}
          mutedColor={styles.muted}
          borderColor={styles.border}
          borderRadius={styles.borderRadius}
        />
      ) : null;
      // With ListenBrainz connected, what they're listening to comes first;
      // the picked song shows when there's nothing recent.
      if (profile.shows_listening && !ctx.exportView) {
        return (
          <ProfileListening
            username={profile.username}
            fallback={song}
            surfaceStyle={styles.surface}
            mutedColor={styles.muted}
            borderRadius={styles.borderRadius}
          />
        );
      }
      return song;
    }
    case "guestbook":
      return (
        <Guestbook
          username={username}
          isOwnProfile={ctx.isOwnProfile}
          isLoggedIn={ctx.isLoggedIn}
          viewerUsername={ctx.viewerUsername}
          styles={styles}
          look={block.config.look ?? "list"}
          initial={ctx.exportView?.guestbook}
          staticView={!!ctx.exportView}
        />
      );
    case "support":
      return <SupportWidget profile={profile} isOwnProfile={ctx.isOwnProfile} isLoggedIn={ctx.isLoggedIn} styles={styles} />;
    case "newsletter":
      return (
        <ProfileSubscribeWidget
          username={username}
          newsletterName={profile.newsletter_name ?? null}
          newsletterDescription={profile.newsletter_description ?? null}
          subscriberCount={profile.subscriber_count ?? 0}
          styles={styles}
          isOwner={ctx.isOwnProfile}
        />
      );
    case "custom_html":
      return ctx.customHtml ? <CustomHtmlWidget content={ctx.customHtml} scopeId={ctx.scopeId} styles={styles} /> : null;
    case "rss":
      return <RssWidget username={username} styles={styles} />;
    default:
      return null;
  }
}

// Decorate redraws the page at every change to a sticker; cards that didn't
// change needn't be drawn again.
const BlockView = memo(ProfileBlockView);

// Wide content in a column of its own; a column of only widgets is an aside.
const MAIN_BLOCKS = new Set(["entries", "profile_card", "pinned"]);

/** Stickers by the block they're on. */
type StickerMap = Map<string, ProfileSticker[]>;

/** How each card is wrapped: Decorate passes its own so stickers can be held. */
export type Place = (block: ProfileBlock, drawn: ReactNode) => ReactNode;

/** A block as visitors see it, with any stickers on it. */
function Placed({ block, ctx, stickers, className, place }: { block: ProfileBlock; ctx: ProfileContext; stickers: StickerMap; className?: string; place?: Place }) {
  if (place) return place(block, <BlockView block={block} ctx={ctx} className={className} />);
  return (
    <StickerHost stickers={stickers.get(block.id) ?? []} accent={ctx.styles.accent} look={!!ctx.look} guard={!ctx.exportView}>
      <ProfileBlockView block={block} ctx={ctx} className={className} />
    </StickerHost>
  );
}

function Column({ column, ctx, many, stickers, place }: { column: ProfileColumn; ctx: ProfileContext; many: boolean; stickers: StickerMap; place?: Place }) {
  const blocks = column.blocks.filter((b) => blockVisible(b, ctx));
  const content = blocks.map((b) => <Placed key={b.id} block={b} ctx={ctx} stickers={stickers} place={place} />);
  if (!many && blocks.length === 1) return content[0];
  const Tag = many && !blocks.some((b) => MAIN_BLOCKS.has(b.type)) ? "aside" : "div";
  return <Tag className="flex flex-col gap-6 min-w-0">{content}</Tag>;
}

function Section({ section, ctx, afterCard, stickers, place }: { section: ProfileSection; ctx: ProfileContext; afterCard: boolean; stickers: StickerMap; place?: Place }): ReactNode {
  const columns = section.columns.filter((c) => c.blocks.some((b) => blockVisible(b, ctx)));
  if (columns.length === 0) return null;

  const visible = columns.flatMap((c) => c.blocks.filter((b) => blockVisible(b, ctx)));

  // A divider on its own carries its own spacing, so themes that give
  // dividers margins (broadsheet, zine…) look as they always did: right under
  // the profile card those margins meet the card's; anywhere else they add to
  // the gap, as they did between entries and widgets.
  if (visible.length === 1 && visible[0].type === "divider") {
    const divider = <Placed block={visible[0]} ctx={ctx} stickers={stickers} place={place} className={afterCard ? "mb-8" : ""} />;
    return afterCard ? divider : <div className="flow-root mb-8" data-section={section.id}>{divider}</div>;
  }

  // flow-root: what's inside keeps its own margins rather than merging them
  // with the gap between sections.
  if (section.style === "flow") {
    return (
      <div className="flow-root mb-8" data-section={section.id}>
        <WidgetColumns className="@2xl:columns-2 @5xl:columns-3">
          {visible.map((b) => <Placed key={b.id} block={b} ctx={ctx} stickers={stickers} place={place} />)}
        </WidgetColumns>
      </div>
    );
  }

  if (columns.length === 1) {
    return (
      <div className="flow-root mb-8" data-section={section.id}>
        <Column column={columns[0]} ctx={ctx} many={false} stickers={stickers} place={place} />
      </div>
    );
  }

  // Side by side from the container's @3xl, one after another below it.
  const tracks = columnTracks(columns);
  return (
    <div
      className="mb-8 grid gap-8 @3xl:grid-cols-[var(--cols-md)] @5xl:grid-cols-[var(--cols-lg)] @6xl:grid-cols-[var(--cols-xl)]"
      style={{ "--cols-md": tracks.md, "--cols-lg": tracks.lg, "--cols-xl": tracks.xl } as React.CSSProperties}
      data-section={section.id}
    >
      {columns.map((c) => <Column key={c.id} column={c} ctx={ctx} many stickers={stickers} place={place} />)}
    </div>
  );
}

/** Stickers a visitor sees, by the block they're on. */
function stickersByBlock(home: ProfileHome, ctx: ProfileContext): StickerMap {
  const stickers: StickerMap = new Map();
  for (const st of visibleStickers(home.stickers ?? [], ctx.isPlus)) {
    stickers.set(st.anchor, [...(stickers.get(st.anchor) ?? []), st]);
  }
  return stickers;
}

/** The page wearing a Look: the scene and card on top, then the writer's rows. */
export function LookLayout({
  home,
  ctx,
  place,
}: {
  home: ProfileHome;
  ctx: ProfileContext;
  place?: Place;
}) {
  const stickers = stickersByBlock(home, ctx);
  const shown = (b: ProfileBlock) => blockVisible(b, ctx);
  const wrap =
    place ??
    ((b: ProfileBlock, drawn: ReactNode) => (
      <StickerHost stickers={stickers.get(b.id) ?? []} accent={LOOK_STICKER_ACCENT} look guard={b.id !== SCENE_ANCHOR && !ctx.exportView}>{drawn}</StickerHost>
    ));
  const { card, rows } = rowsBelowCard(home, shown);
  const visible = rows.flatMap((s) => s.columns.flatMap((c) => c.blocks));
  const first = (type: ProfileBlock["type"]) => visible.find((b) => b.type === type)?.id;
  return (
    <div className="lk-body">
      <div className="lk-top">
        <LookHeader
          {...ctx.card}
          look={ctx.look!}
          profileHref={ctx.profileHref}
          links={{ guestbook: !!first("guestbook"), music: first("music"), photo: first("photo") }}
          card={card ?? { id: "b-profile-card", type: "profile_card", config: {} }}
          wrap={wrap}
        />
      </div>
      <LookCut />
      <LookInk n={0} />
      {rows.map((s, i) => (
        <Fragment key={s.id}>
          {i > 0 && <LookInk n={i} />}
          <LookRow section={s} draw={(b) => wrap(b, <BlockView block={b} ctx={ctx} />)} />
        </Fragment>
      ))}
      {ctx.stickerGivers && ctx.stickerGivers.length > 0 && <StickerGivers givers={ctx.stickerGivers} />}
    </div>
  );
}

/** The whole arrangement: sections down the page, in the writer's order. */
export function ProfileLayout({ home, ctx, place }: { home: ProfileHome; ctx: ProfileContext; place?: Place }) {
  if (ctx.look) return <LookLayout home={home} ctx={ctx} place={place} />;
  const stickers = stickersByBlock(home, ctx);
  return (
    <div className="[&>*:last-child]:mb-0">
      {home.sections.map((s, i) => (
        <Section
          key={s.id}
          section={s}
          ctx={ctx}
          stickers={stickers}
          place={place}
          afterCard={i > 0 && home.sections[i - 1].columns.some((c) => c.blocks.some((b) => b.type === "profile_card"))}
        />
      ))}
      {ctx.stickerGivers && ctx.stickerGivers.length > 0 && <StickerGivers givers={ctx.stickerGivers} />}
    </div>
  );
}

/** "Stickers from @marko and @jon": who gave the stickers on this page. */
function StickerGivers({ givers }: { givers: StickerGiver[] }) {
  const shown = givers.slice(0, 6);
  const more = givers.length - shown.length;
  return (
    <p className="sticker-givers">
      Stickers from{" "}
      {shown.map((g, i) => (
        <span key={g.username}>
          {i > 0 && (i === shown.length - 1 && more === 0 ? " and " : ", ")}
          <Link href={`/${g.username}`} data-calling-card={g.username}>{g.display_name || `@${g.username}`}</Link>
        </span>
      ))}
      {more > 0 && ` and ${more} more`}
    </p>
  );
}
