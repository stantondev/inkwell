import type { LookId } from "./page-looks";
import type { PagePattern, ProfileHome } from "./profile-home";

/**
 * Changes what the signed-in writer's page wears and nothing else: a Look (null
 * takes it off) and/or the wallpaper. Decorate and Arrange hold the whole page
 * and save it whole; Customize and setup don't, so they use this.
 */
export async function wear(changes: { look?: LookId | null; pattern?: PagePattern }): Promise<{ home?: ProfileHome; error?: string }> {
  try {
    const res = await fetch("/api/me/home/look", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(changes),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) return { home: data.data as ProfileHome };
    return { error: typeof data.error === "string" ? data.error : "That didn't save. Please try again." };
  } catch {
    return { error: "We couldn't reach Inkwell just now. Please try again." };
  }
}
