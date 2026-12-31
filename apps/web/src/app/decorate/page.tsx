import type { Metadata } from "next";

import { requireSession } from "@/lib/require-session";
import { EMPTY_PROFILE_FILTERS } from "@/lib/profile-archive-params";
import { loadProfile } from "@/app/[username]/load-profile";
import { Decorate } from "./decorate";

export const metadata: Metadata = {
  title: "Decorate my page",
  robots: { index: false, follow: false },
};

// Decorate: the writer's own page with their hands on it. Made for a phone
// first (swipe through Looks, carry stickers with a finger), and it works the
// same with a mouse. Saves to PUT /api/me/home, like Arrange my page.
export default async function DecoratePage() {
  const session = await requireSession("/decorate");
  const username = session.user.username;

  const loaded = await loadProfile(username, session, { filters: EMPTY_PROFILE_FILTERS, page: 1 }, { countView: false });
  if (loaded.kind !== "ok") throw new Error("Couldn't load your page to decorate it.");

  return <Decorate initialHome={loaded.home} ctx={loaded.ctx} frame={loaded.frame} username={username} />;
}
