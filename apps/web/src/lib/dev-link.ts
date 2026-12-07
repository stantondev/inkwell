/**
 * Local development only: the API writes the on-screen sign-in link for the
 * usual web port (3000). When this page is served from another local port
 * (a second dev server), point the link at the server you are actually on,
 * or clicking it opens a port where nothing is running.
 */
export function localDevLink(link: string | undefined): string | undefined {
  if (!link || typeof window === "undefined") return link;
  try {
    const u = new URL(link);
    const local = (h: string) => h === "localhost" || h === "127.0.0.1" || h.endsWith(".localhost");
    if (local(u.hostname) && local(window.location.hostname) && u.origin !== window.location.origin) {
      return window.location.origin + u.pathname + u.search + u.hash;
    }
  } catch {}
  return link;
}
