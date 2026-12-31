import { headers } from "next/headers";
import type { SessionUser } from "@/lib/session";
import { Nav } from "./nav";
import { Sidebar } from "./sidebar";
import { Footer } from "./footer";
import { BottomTabBar } from "./bottom-tab-bar";
import { MobileTopBar } from "./mobile-top-bar";
import { QuickSearch } from "./quick-search";
import { JotComposer } from "./jot-composer";
import { NotificationToaster } from "./notification-toaster";
import { MobileViewport } from "./mobile-viewport";
import { SeasonProvider } from "./seasonal/season-context";
import { HalloweenAtmosphere } from "./seasonal/halloween-atmosphere";
import { HolidayAtmosphere } from "./seasonal/holiday-atmosphere";
import type { SeasonId } from "@/lib/seasons";
import type { AppPlatform } from "@/lib/native-app";
import { AppBridge } from "./app-bridge";
import { CallingCards } from "./calling-cards";
import type { NavStyle } from "@/lib/nav-style";
import { NewYearEnvelope } from "./new-year-envelope";
import { envelopeDue, newYearSeason } from "@/lib/new-year";

/**
 * AppShell — layout wrapper that handles sidebar vs top nav routing.
 *
 * - Logged-in desktop (lg+): left sidebar + content with margin-left
 * - Logged-in mobile/tablet (<lg): mobile top bar + bottom tab bar
 * - Logged-out (all sizes): top nav with Sign in / Get started
 * - Custom domain: simplified chrome — author name header + Powered by Inkwell footer
 */
export async function AppShell({
  user,
  sessionUnavailable = false,
  season = null,
  app = null,
  navStyle = "contents",
  children,
}: {
  user: SessionUser | null;
  /** The API couldn't be reached — don't offer "Sign in" to someone who may be signed in. */
  sessionUnavailable?: boolean;
  /** The holiday the site is dressed for (lib/seasons.ts), already off for readers who turned it off. */
  season?: SeasonId | null;
  /** Inside the Inkwell app: it draws the tab bar, so the page leaves out its own and the footer. */
  app?: AppPlatform | null;
  /** Desktop navigation: the sidebar, or the index tabs being tried (lib/nav-style.ts). */
  navStyle?: NavStyle;
  children: React.ReactNode;
}) {
  const headersList = await headers();
  const customDomain = headersList.get("x-custom-domain");
  const customDomainUsername = headersList.get("x-custom-domain-username");

  // Custom domain mode — no header, no sidebar, no app nav. Same for a page
  // drawn for "Download as a website" (app/api/me/site-export).
  if ((customDomain && customDomainUsername) || headersList.get("x-inkwell-export") === "1") {
    return (
      <main className="flex flex-col min-h-screen no-sidebar">
        {children}
      </main>
    );
  }

  // Standard mode
  return (
    <SeasonProvider season={season}>
      {/* Logged-in mobile: MobileTopBar (<lg only) */}
      {user && (
        // Sticky on this wrapper, not on the header inside it: a sticky element
        // can't outrun its parent, and this div is exactly the header's height,
        // so the header used to scroll away with the page.
        <div className="lg:hidden mobile-top-bar-shell">
          <MobileTopBar
            username={user.username}
            unreadLetterCount={user.unread_letter_count ?? 0}
            unreadNotificationCount={user.unread_notification_count ?? 0}
            draftCount={user.draft_count ?? 0}
            quiet={navStyle === "tabs"}
          />
        </div>
      )}

      {/* Logged-out: standard Nav (all sizes) */}
      {!user && <Nav user={null} hideAuthLinks={sessionUnavailable} />}

      {/* Sidebar — desktop only, logged-in only */}
      {user && <Sidebar user={user} navStyle={navStyle} />}

      {/* Quick search: the magnifying glass in the sidebar / top bars, ⌘K and "/" */}
      <QuickSearch signedIn={!!user} username={user?.username ?? null} />

      {/* Calling cards: rest the pointer on a writer's name */}
      {user?.settings?.calling_cards !== false && <CallingCards signedIn={!!user} />}

      {/* Jot composer for Stickies — opened from the sidebar, feed and profile */}
      {user && <JotComposer />}

      {/* Pop-ups for notifications and letters that arrive while you're here */}
      {user && <NotificationToaster />}

      {/* The New Year page's sealed letter: once, at a member's next visit */}
      {user && newYearSeason() && (
        <NewYearEnvelope
          due={envelopeDue(user)}
          name={user.display_name || user.username}
          whatsNewSeen={(user.settings?.whats_new_seen as string | undefined) ?? null}
        />
      )}

      {/* Keyboard-aware CSS variables + pull-to-refresh on phones */}
      <MobileViewport signedIn={!!user} />

      {/* Main content area — bottom padding on mobile for tab bar clearance */}
      <main className={`app-content flex flex-col min-h-screen ${user ? `lg:min-h-0${app ? "" : " has-bottom-tabs"}` : "no-sidebar"}`}>
        <div className="flex-1">
          {children}
        </div>
        {!app && <Footer />}
      </main>

      {/* Tells the app who's signed in and what's unread (app only). */}
      {app && <AppBridge user={user} />}

      {/* Bottom tab bar — mobile/tablet only, logged-in only (the app draws its own) */}
      {user && !app && (
        <BottomTabBar
          username={user.username}
          displayName={user.display_name || user.username}
          avatarUrl={user.avatar_url}
          avatarFrame={user.avatar_frame}
          avatarAnimation={user.avatar_animation}
          subscriptionTier={user.subscription_tier}
          inkDonorStatus={user.ink_donor_status}
          foundingMemberNumber={user.founding_member_number ?? null}
          isAdmin={user.is_admin}
          selfHosted={user.self_hosted}
          unreadNotificationCount={user.unread_notification_count ?? 0}
          unreadLetterCount={user.unread_letter_count ?? 0}
          draftCount={user.draft_count ?? 0}
        />
      )}

      {/* Holiday decorations: bats, a spider, the pumpkin's tricks */}
      <HalloweenAtmosphere />
      <HolidayAtmosphere sidebar={!!user} />
    </SeasonProvider>
  );
}
