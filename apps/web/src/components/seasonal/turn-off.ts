import { SEASON_COOKIE } from "@/lib/seasons";

/**
 * Turn seasonal decorations off for this reader: a cookie for this browser
 * (so it works signed out) and the account setting when signed in. Reloads,
 * because the server draws the decorations.
 */
export async function turnOffDecorations(signedIn: boolean): Promise<void> {
  document.cookie = `${SEASON_COOKIE}=off; path=/; max-age=${60 * 60 * 24 * 60}; samesite=lax`;
  if (signedIn) {
    try {
      await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings: { seasonal_decorations: false } }),
      });
    } catch {
      /* the cookie still turns them off in this browser */
    }
  }
  window.location.reload();
}
