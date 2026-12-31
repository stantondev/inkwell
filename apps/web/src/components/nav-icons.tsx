// Shared SVG icon components for navigation (bottom tab bar, more sheet, sidebar)
// 16x16 default, accept size override via props

const iconProps = {
  width: 16,
  height: 16,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true as const,
};

type IconProps = { size?: number };
function ip(size?: number) {
  return size ? { ...iconProps, width: size, height: size } : iconProps;
}

export function FeedIcon({ size }: IconProps = {}) { return <svg {...ip(size)}><path d="M4 11a9 9 0 0 1 9 9" /><path d="M4 4a16 16 0 0 1 16 16" /><circle cx="5" cy="19" r="1" /></svg>; }
export function ExploreIcon({ size }: IconProps = {}) { return <svg {...ip(size)}><circle cx="12" cy="12" r="10" /><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" /></svg>; }
export function GazetteIcon({ size }: IconProps = {}) { return <svg {...ip(size)}><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" /><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" /></svg>; }
export function PenPalsIcon({ size }: IconProps = {}) { return <svg {...ip(size)}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>; }
export function WriteIcon({ size }: IconProps = {}) { return <svg {...ip(size)}><path d="M12 5v14M5 12h14" /></svg>; }
export function DraftsIcon({ size }: IconProps = {}) { return <svg {...ip(size)}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /><polyline points="10 9 9 9 8 9" /></svg>; }
export function NotificationsIcon({ size }: IconProps = {}) { return <svg {...ip(size)}><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></svg>; }
export function SearchIcon({ size }: IconProps = {}) { return <svg {...ip(size)}><circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" /></svg>; }
export function ProfileIcon({ size }: IconProps = {}) { return <svg {...ip(size)}><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>; }
export function SettingsIcon({ size }: IconProps = {}) { return <svg {...ip(size)}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>; }
export function RoadmapIcon({ size }: IconProps = {}) { return <svg {...ip(size)}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>; }
export function InviteIcon({ size }: IconProps = {}) { return <svg {...ip(size)}><line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" /></svg>; }
export function PollsIcon({ size }: IconProps = {}) { return <svg {...ip(size)}><rect x="4" y="14" width="4" height="6" rx="1" /><rect x="10" y="8" width="4" height="12" rx="1" /><rect x="16" y="4" width="4" height="16" rx="1" /></svg>; }
export function CirclesIcon({ size }: IconProps = {}) { return <svg {...ip(size)}><circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="2" /></svg>; }
export function AdminIcon({ size }: IconProps = {}) { return <svg {...ip(size)}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>; }
export function LettersIcon({ size }: IconProps = {}) { return <svg {...ip(size)}><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" /></svg>; }
// The welcome letter at /letter: an opened envelope, so it never reads as the Letters inbox.
export function WelcomeLetterIcon({ size }: IconProps = {}) { return <svg {...ip(size)}><path d="M3 10l9-6 9 6v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" /><polyline points="3 10 12 15.5 21 10" /><line x1="9.5" y1="9" x2="14.5" y2="9" /></svg>; }
export function SavedIcon({ size }: IconProps = {}) { return <svg {...ip(size)} fill="currentColor"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" /></svg>; }
export function StampAlbumIcon({ size }: IconProps = {}) { return <svg {...ip(size)}><rect x="5" y="3" width="14" height="18" rx="0.5" strokeDasharray="2 1.6" /><rect x="8" y="6.5" width="8" height="8" rx="0.5" /><path d="M8 18h8" /></svg>; }
/** A crescent and a star: the New Year page. */
export function NewYearIcon({ size }: IconProps = {}) { return <svg {...ip(size)}><path d="M19.5 14.6A8 8 0 1 1 10.2 4.3a6.4 6.4 0 0 0 9.3 10.3z" /><path d="M17.6 3.6v4M15.6 5.6h4" /></svg>; }
export function BirthChartIcon({ size }: IconProps = {}) { return <svg {...ip(size)}><circle cx="12" cy="12" r="9" /><ellipse cx="12" cy="12" rx="9" ry="3.4" /><circle cx="12" cy="12" r="1.3" /><circle cx="16.5" cy="7.5" r="0.9" /><circle cx="7" cy="15.5" r="0.9" /></svg>; }
export function PostsIcon({ size }: IconProps = {}) { return <svg {...ip(size)}><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></svg>; }
export function ReadersIcon({ size }: IconProps = {}) { return <svg {...ip(size)}><line x1="6" y1="20" x2="6" y2="13" /><line x1="12" y1="20" x2="12" y2="6" /><line x1="18" y1="20" x2="18" y2="10" /></svg>; }
export function HelpIcon({ size }: IconProps = {}) { return <svg {...ip(size)}><circle cx="12" cy="12" r="10" /><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" /><line x1="12" y1="17" x2="12.01" y2="17" /></svg>; }
export function SignOutIcon({ size }: IconProps = {}) { return <svg {...ip(size)}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>; }
