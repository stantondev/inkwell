/**
 * Which desktop navigation a signed-in reader gets.
 *
 * "contents" is the 260px sidebar (components/sidebar-nav.tsx). "tabs" is the
 * index tabs (components/index-tabs.tsx), being tried from 2026-12-07: it is
 * switched on per browser by the cookie below, set at /dev/nav?style=tabs and
 * cleared at /dev/nav?style=contents. Nobody gets it by default.
 */
export const NAV_COOKIE = "inkwell-nav";
export type NavStyle = "contents" | "tabs";

export function navStyleOf(cookieValue: string | undefined): NavStyle {
  return cookieValue === "tabs" ? "tabs" : "contents";
}
