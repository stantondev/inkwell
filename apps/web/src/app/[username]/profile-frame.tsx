import { ProfileEffects } from "@/components/profile-effects";
import type { ProfileStyles, ProfileUser } from "./profile-types";
import type { PagePattern } from "@/lib/profile-home";
import type { LookId } from "@/lib/page-looks";
import { LookTaskbar } from "./looks/look-page";
import { lookFontVars } from "./looks/look-fonts";
import "./looks/looks.css";

export interface ProfileFrameProps {
  profile: ProfileUser;
  styles: ProfileStyles;
  isPlus: boolean;
  hasCustomBackground: boolean;
  fontFamily?: string;
  customCssStyles: string | null;
  /** The Look the page wears, set by `dressed` (looks/look-page.tsx). */
  look?: LookId | null;
  scopeId: string;
}

/**
 * The writer's themed surroundings: colours, background picture, effects
 * and custom CSS, with the page's container inside (its breakpoints are
 * container queries, so a page looks the same whatever else is on screen).
 */
export function ProfileFrame({
  frame,
  containerClassName,
  children,
  before,
  pattern,
}: {
  frame: ProfileFrameProps;
  containerClassName: string;
  children: React.ReactNode;
  before?: React.ReactNode;
  /** The page's background pattern (not drawn over a background picture). */
  pattern?: PagePattern;
}) {
  const { profile, styles, isPlus, hasCustomBackground } = frame;
  if (frame.look) {
    // looks.css does the rest from `data-look`; the time of day is added on the
    // reader's side (looks/look-scene.tsx), which React needn't know about.
    return (
      <div className={`lk-page ${lookFontVars}`} data-profile-wrapper data-look={frame.look} suppressHydrationWarning>
        {before}
        <div id={frame.scopeId} className="profile-page-container @container mx-auto overflow-hidden">
          {children}
        </div>
        <LookTaskbar />
      </div>
    );
  }
  const shownPattern = pattern && pattern !== "none" && !hasCustomBackground ? pattern : undefined;
  return (
    <div className={`min-h-screen relative ${styles.themeClass}`} data-profile-wrapper data-page-pattern={shownPattern} style={{
      ...styles.page,
      ...(hasCustomBackground ? { background: "transparent" } : {}),
    }}>
      {before}
      {hasCustomBackground && (
        <div className="fixed inset-0 -z-10" style={{
          backgroundImage: `url(${profile.profile_background_url})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundAttachment: "fixed",
          backgroundColor: styles.page.background || "var(--background)",
        }} />
      )}

      {/* Profile particle effects (Plus only) */}
      {profile.profile_effect && isPlus && (
        <ProfileEffects
          effect={profile.profile_effect}
          intensity={profile.profile_effect_intensity ?? "subtle"}
        />
      )}

      {/* Custom CSS from profile_css field */}
      {frame.customCssStyles && (
        <style dangerouslySetInnerHTML={{ __html: frame.customCssStyles }} />
      )}

      <div id={frame.scopeId} className={`profile-page-container @container mx-auto ${containerClassName} overflow-hidden`}
        style={{ fontFamily: frame.fontFamily }}>
        {children}
      </div>
    </div>
  );
}
