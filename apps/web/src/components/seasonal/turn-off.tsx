"use client";

import { useState } from "react";
import { SEASON_COOKIE, seasonKey, type SeasonId } from "@/lib/seasons";

/** Remember the choice in this browser (signed-out visitors have nowhere else to keep it). */
export function setSeasonCookie(value: string | null): void {
  document.cookie = value
    ? `${SEASON_COOKIE}=${value}; path=/; max-age=${60 * 60 * 24 * 60}; samesite=lax`
    : `${SEASON_COOKIE}=; path=/; max-age=0; samesite=lax`;
}

/**
 * "Turn off seasonal decorations", at the foot of a season's popup. It asks
 * first: one tap used to turn off every later holiday, on every device,
 * without saying so (someone who switched Hallowe'en off then couldn't find
 * the advent calendar).
 */
export function TurnOffDecorations({ signedIn, season, loses }: {
  signedIn: boolean;
  season: SeasonId;
  /** What goes away with the decorations, e.g. "The advent calendar". */
  loses: string;
}) {
  const [asking, setAsking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const turnOff = async (everyHoliday: boolean) => {
    const key = seasonKey(season);
    setSaving(true);
    setFailed(false);
    if (signedIn) {
      try {
        const res = await fetch("/api/me", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ settings: everyHoliday ? { seasonal_decorations: false } : { seasonal_hidden: key } }),
        });
        if (!res.ok) throw new Error();
      } catch {
        setSaving(false);
        setFailed(true);
        return;
      }
    }
    setSeasonCookie(everyHoliday ? "off" : key);
    // The server draws the decorations, so reload to show the change.
    window.location.reload();
  };

  if (!asking) {
    return (
      <button type="button" className="tot-off" onClick={() => setAsking(true)}>
        Turn off seasonal decorations
      </button>
    );
  }

  return (
    <div className="tot-off-ask" role="group" aria-label="Turn off seasonal decorations">
      <p className="tot-off-title">Turn the decorations off?</p>
      <p>
        {signedIn
          ? `${loses} goes too, everywhere you’re signed in. To bring it all back: Settings → Site appearance.`
          : `${loses} goes too, in this browser.`}
      </p>
      <div className="tot-off-choices">
        <button type="button" disabled={saving} onClick={() => turnOff(false)}>Just this holiday</button>
        <button type="button" disabled={saving} onClick={() => turnOff(true)}>Every holiday</button>
        <button type="button" disabled={saving} onClick={() => setAsking(false)}>Keep them</button>
      </div>
      {failed && <p role="alert" className="tot-off-error">That didn&rsquo;t save. Try again in a moment.</p>}
    </div>
  );
}
