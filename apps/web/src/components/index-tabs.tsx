"use client";

import { newYearLabel, newYearSeason } from "@/lib/new-year";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { AvatarWithFrame } from "./avatar-with-frame";
import { QuickSearchButton } from "./quick-search";
import { TrickOrTreat } from "./seasonal/trick-or-treat";
import { AdventCalendar } from "./seasonal/advent-calendar";
import { PollWidget, type PollData } from "./poll-widget";
import { openJot } from "@/lib/stickies";
import {
  type Notification, notificationText, getActorInfo, getNotificationHref,
} from "@/lib/notification-format";
import {
  FeedIcon, ExploreIcon, GazetteIcon, CirclesIcon, NotificationsIcon, LettersIcon,
  PenPalsIcon, DraftsIcon, PostsIcon, SavedIcon, ReadersIcon, StampAlbumIcon, BirthChartIcon, NewYearIcon, PollsIcon, RoadmapIcon,
  ProfileIcon,
} from "./nav-icons";

/**
 * Index tabs: the desktop navigation as divider tabs on the edge of the book
 * (tried from 2026-12-07 behind the `inkwell-nav` cookie, see lib/nav-style.ts).
 *
 * A 64px rail instead of the 260px contents page. Each tab is a link to its
 * section's main page; hovering or focusing it slides that section out as a
 * leaf of paper over the content, so nothing on the page moves. On screens
 * without hover the first tap opens the leaf.
 */

type TabId = "write" | "read" | "post" | "journal" | "community";

const ip = {
  width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
  strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true as const,
};
function PenIcon() { return <svg {...ip}><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>; }
function BookIcon() { return <svg {...ip}><path d="M12 7c-2-1.5-5-2-8.5-1.5v13C7 18 10 18.5 12 20" /><path d="M12 7c2-1.5 5-2 8.5-1.5v13C17 18 14 18.5 12 20" /><path d="M12 7v13" /></svg>; }
function JournalIcon() { return <svg {...ip}><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M9 3v18" /><path d="M12.5 8H16M12.5 12H16" /></svg>; }
function PeopleIcon() { return <svg {...ip}><circle cx="9" cy="9" r="3" /><path d="M3.5 19c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5" /><circle cx="17" cy="8" r="2.3" /><path d="M16.5 13.6c2.2.2 3.6 1.5 4 3.9" /></svg>; }
function StickyIcon() { return <svg {...ip} width="16" height="16"><path d="M15.5 3H5a2 2 0 0 0-2 2v14c0 1.1.9 2 2 2h14a2 2 0 0 0 2-2V8.5L15.5 3Z" /><path d="M15 3v6h6" /></svg>; }
function FeedbackIcon() { return <svg {...ip} width="16" height="16"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /><path d="M12 8v4M10 10h4" /></svg>; }

/** The letter tray: one envelope, with up to two more stacked behind it as unread letters wait. */
function EnvelopeStack({ count }: { count: number }) {
  const extra = Math.min(Math.max(count - 1, 0), 2);
  return (
    <svg width="24" height="22" viewBox="0 0 24 22" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {extra >= 2 && <path d="M7.5 2.5h13a1 1 0 0 1 1 1V12" opacity="0.45" />}
      {extra >= 1 && <path d="M5.5 5h13a1 1 0 0 1 1 1v8.5" opacity="0.7" />}
      <rect x="2.5" y="7.5" width="15.5" height="11.5" rx="1.5" className={count > 0 ? "index-envelope--waiting" : undefined} />
      <path d="M3 8.5l7.25 5.5 7.25-5.5" />
    </svg>
  );
}

function LeafLink({ href, icon, label, badge, quiet, active }: {
  href: string; icon: React.ReactNode; label: string; badge?: number; quiet?: boolean; active: boolean;
}) {
  return (
    <Link href={href} className={`sidebar-nav-link ${active ? "sidebar-nav-link--active" : ""}`} aria-current={active ? "page" : undefined}>
      <span className="sidebar-nav-icon">{icon}</span>
      <span className="sidebar-nav-label">{label}</span>
      {badge != null && badge > 0 && (
        <>
          <span className="sidebar-dot-leader" />
          <span className="sidebar-nav-badge" data-danger={quiet ? undefined : "true"}>{badge > 99 ? "99+" : badge}</span>
        </>
      )}
    </Link>
  );
}

// What arrived lately, shown in the Post leaf. Shared by every open so a
// second hover within half a minute doesn't ask again.
let latelyCache: { at: number; items: Notification[] } | null = null;

function Lately({ show }: { show: boolean }) {
  const [items, setItems] = useState<Notification[] | null>(latelyCache?.items ?? null);
  useEffect(() => {
    if (!show) return;
    if (latelyCache && Date.now() - latelyCache.at < 30_000) { setItems(latelyCache.items); return; }
    let gone = false;
    fetch("/api/notifications", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const list: Notification[] = Array.isArray(d?.data) ? d.data.slice(0, 4) : [];
        latelyCache = { at: Date.now(), items: list };
        if (!gone) setItems(list);
      })
      .catch(() => {});
    return () => { gone = true; };
  }, [show]);

  if (!items || items.length === 0) return null;
  return (
    <div className="index-lately">
      <p className="index-lately-heading">Lately</p>
      {items.map((n) => {
        const actor = getActorInfo(n);
        const href = getNotificationHref(n) ?? "/notifications";
        const external = /^https?:/.test(href);
        const body = (
          <>
            {!n.read && <span className="index-lately-dot" aria-label="Unread" />}
            <span><strong>{actor.displayName}</strong> {notificationText(n)}</span>
          </>
        );
        return external
          ? <a key={n.id} href={href} target="_blank" rel="noopener noreferrer" className="index-lately-item">{body}</a>
          : <Link key={n.id} href={href} className="index-lately-item">{body}</Link>;
      })}
    </div>
  );
}

export interface IndexTabsProps {
  username: string;
  displayName: string;
  avatarUrl: string | null;
  avatarFrame?: string | null;
  avatarAnimation?: string | null;
  subscriptionTier?: string;
  draftCount: number;
  unreadNotificationCount: number;
  unreadLetterCount: number;
  activePoll?: PollData | null;
  whatsNewUnread: boolean;
  accountRef: React.RefObject<HTMLButtonElement | null>;
  menuOpen: boolean;
  onAccount: () => void;
}

export function IndexTabs({
  username, displayName, avatarUrl, avatarFrame, avatarAnimation, subscriptionTier,
  draftCount, unreadNotificationCount, unreadLetterCount, activePoll, whatsNewUnread,
  accountRef, menuOpen, onAccount,
}: IndexTabsProps) {
  const pathname = usePathname();
  const [openId, setOpenId] = useState<TabId | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const railRef = useRef<HTMLDivElement>(null);

  const openIdRef = useRef<TabId | null>(null);
  openIdRef.current = openId;

  const clear = () => { if (timer.current) { clearTimeout(timer.current); timer.current = null; } };
  const openSoon = useCallback((id: TabId) => {
    clear();
    // A short wait, so sweeping the pointer across the rail on the way to the
    // page doesn't flap every leaf open.
    timer.current = setTimeout(() => setOpenId(id), openIdRef.current ? 60 : 140);
  }, []);
  const closeSoon = useCallback(() => {
    clear();
    timer.current = setTimeout(() => setOpenId(null), 260);
  }, []);
  useEffect(() => { clear(); setOpenId(null); }, [pathname]);
  useEffect(() => () => clear(), []);

  useEffect(() => {
    if (!openId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const tab = railRef.current?.querySelector<HTMLElement>(`[data-tab="${openId}"] .index-tab`);
      setOpenId(null);
      tab?.focus();
    };
    const onDown = (e: PointerEvent) => {
      if (!railRef.current?.contains(e.target as Node)) setOpenId(null);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [openId]);

  const is = (href: string) => {
    if (["/feed", "/explore", "/roadmap"].includes(href)) return pathname === href;
    return pathname === href || pathname.startsWith(href + "/");
  };
  const journalPage = `/${username}`;
  const section: TabId | null =
    is("/editor") ? "write"
    : ["/feed", "/explore", "/gazette", "/circles"].some(is) ? "read"
    : ["/notifications", "/letters", "/pen-pals"].some(is) ? "post"
    : pathname === journalPage || ["/drafts", "/manage", "/saved", "/readers", "/stamp-album", "/chart", "/new-year"].some(is) ? "journal"
    : ["/polls", "/roadmap"].some(is) || pathname === "/roadmap/new" ? "community"
    : null;

  const pollWaiting = !!activePoll && !activePoll.my_vote;
  const unread = unreadNotificationCount + unreadLetterCount;

  function Tab({ id, href, label, icon, title, badge, children }: {
    id: TabId; href: string; label: string; icon: React.ReactNode; title: string; badge?: React.ReactNode; children: React.ReactNode;
  }) {
    const open = openId === id;
    return (
      <div
        className="index-tab-group"
        data-tab={id}
        data-open={open ? "" : undefined}
        onPointerEnter={(e) => { if (e.pointerType === "mouse") openSoon(id); }}
        onPointerLeave={(e) => { if (e.pointerType === "mouse") closeSoon(); }}
        onFocus={() => { clear(); setOpenId(id); }}
        onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) closeSoon(); }}
      >
        <Link
          href={href}
          className={`index-tab index-tab--${id}${section === id ? " index-tab--current" : ""}`}
          aria-expanded={open}
          aria-controls={`index-leaf-${id}`}
          onClick={(e) => {
            // No hover on this screen: the first tap opens the leaf, the second goes.
            if (!open && window.matchMedia("(hover: none)").matches) { e.preventDefault(); clear(); setOpenId(id); }
          }}
        >
          <span className="index-tab-icon">{icon}</span>
          <span className="index-tab-label">{label}</span>
          {badge}
        </Link>
        <div id={`index-leaf-${id}`} className="index-leaf" role="group" aria-label={title} hidden={!open}>
          <p className="index-leaf-title">{title}</p>
          {children}
        </div>
      </div>
    );
  }

  return (
    <div className="index-rail-inner" ref={railRef}>
      <Link href="/feed" className="index-nib" aria-label="Inkwell — your feed" title="Your feed">
        <span className="index-nib-mark" aria-hidden="true" />
      </Link>
      <div className="index-season">
        <TrickOrTreat signedIn />
        <AdventCalendar signedIn />
      </div>

      <nav className="index-tabs" aria-label="Sections">
        {Tab({
          id: "write", href: "/editor", label: "Write", icon: <PenIcon />, title: "Write",
          children: (
            <>
              <LeafLink href="/editor" icon={<PenIcon />} label="Write an entry" active={is("/editor")} />
              <button type="button" className="sidebar-nav-link index-leaf-button" onClick={() => { setOpenId(null); openJot(); }}>
                <span className="sidebar-nav-icon"><StickyIcon /></span>
                <span className="sidebar-nav-label">Jot a sticky</span>
              </button>
              <LeafLink href="/drafts" icon={<DraftsIcon />} label="Drafts" badge={draftCount} quiet active={is("/drafts")} />
            </>
          ),
        })}
        {Tab({
          id: "read", href: "/feed", label: "Read", icon: <BookIcon />, title: "I. Read",
          children: (
            <>
              <LeafLink href="/feed" icon={<FeedIcon />} label="Feed" active={is("/feed")} />
              <LeafLink href="/explore" icon={<ExploreIcon />} label="Explore" active={is("/explore")} />
              <LeafLink href="/gazette" icon={<GazetteIcon />} label="Gazette" active={is("/gazette")} />
              <LeafLink href="/circles" icon={<CirclesIcon />} label="Circles" active={is("/circles")} />
            </>
          ),
        })}
        {Tab({
          id: "post", href: unreadLetterCount > 0 || unreadNotificationCount === 0 ? "/letters" : "/notifications",
          label: "Post", icon: <EnvelopeStack count={unreadLetterCount} />, title: "II. Correspondence",
          badge: unread > 0 ? <span className="index-tab-count" aria-label={`${unread} unread`}>{unread > 99 ? "99+" : unread}</span> : null,
          children: (
            <>
              <LeafLink href="/notifications" icon={<NotificationsIcon />} label="Notifications" badge={unreadNotificationCount} active={is("/notifications")} />
              <LeafLink href="/letters" icon={<LettersIcon />} label="Letters" badge={unreadLetterCount} active={is("/letters")} />
              <LeafLink href="/pen-pals" icon={<PenPalsIcon />} label="Pen Pals" active={is("/pen-pals")} />
              <Lately show={openId === "post"} />
            </>
          ),
        })}
        {Tab({
          id: "journal", href: journalPage, label: "Journal", icon: <JournalIcon />, title: "III. Your journal",
          children: (
            <>
              <LeafLink href={journalPage} icon={<ProfileIcon />} label="Your journal page" active={pathname === journalPage} />
              <LeafLink href="/drafts" icon={<DraftsIcon />} label="Drafts" badge={draftCount} quiet active={is("/drafts")} />
              <LeafLink href="/manage" icon={<PostsIcon />} label="Posts" active={is("/manage")} />
              <LeafLink href="/saved" icon={<SavedIcon />} label="Bookmarks" active={is("/saved")} />
              <LeafLink href="/readers" icon={<ReadersIcon />} label="Readers" active={is("/readers")} />
              <LeafLink href="/stamp-album" icon={<StampAlbumIcon />} label="Stamp album" active={is("/stamp-album")} />
              {newYearSeason() && <LeafLink href="/new-year" icon={<NewYearIcon />} label={newYearLabel()} active={is("/new-year")} />}
              <LeafLink href="/chart" icon={<BirthChartIcon />} label="Birth chart" active={is("/chart")} />
            </>
          ),
        })}
        {Tab({
          id: "community", href: "/roadmap", label: "Forum", icon: <PeopleIcon />, title: "IV. Community",
          badge: pollWaiting ? <span className="index-tab-pip" aria-label="A poll is open" /> : null,
          children: (
            <>
              <LeafLink href="/polls" icon={<PollsIcon />} label="Polls" active={is("/polls")} />
              <LeafLink href="/roadmap" icon={<RoadmapIcon />} label="Roadmap" active={is("/roadmap")} />
              <LeafLink href="/roadmap/new" icon={<FeedbackIcon />} label="Send feedback" active={pathname === "/roadmap/new"} />
              {pollWaiting && openId === "community" && (
                <div style={{ padding: "6px 0 0" }}>
                  <PollWidget poll={activePoll!} compact isLoggedIn={true} />
                </div>
              )}
            </>
          ),
        })}
      </nav>

      <div className="index-foot">
        <QuickSearchButton className="index-foot-btn" size={19} />
        <button
          ref={accountRef}
          type="button"
          className={`index-account${menuOpen ? " index-account--open" : ""}`}
          onClick={onAccount}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          aria-label={`Your account, ${displayName}`}
          title={displayName}
        >
          <AvatarWithFrame url={avatarUrl} name={displayName} size={34} frame={avatarFrame} animation={avatarAnimation} subscriptionTier={subscriptionTier} />
          {whatsNewUnread && <span className="whats-new-dot index-account-dot" aria-label="Something new on Inkwell" />}
        </button>
      </div>
    </div>
  );
}
