"use client";

import { useEffect, useState } from "react";
import { usePushSubscription } from "@/hooks/use-push-subscription";
import { inApp } from "@/lib/native-app";
import { previewChime } from "@/lib/notification-sound";
import { playStampThunk, setStampSoundPreference } from "@/lib/stamp-sound";

export function NotificationSettings() {
  const [soundsMuted, setSoundsMuted] = useState(false);
  const [autoMarkRead, setAutoMarkRead] = useState(false);
  const [hideBadges, setHideBadges] = useState(false);
  const [popupsDisabled, setPopupsDisabled] = useState(false);
  const [newEntryNoticesDisabled, setNewEntryNoticesDisabled] = useState(false);
  const [firstEntryNotices, setFirstEntryNotices] = useState(false);
  const [pushDisabled, setPushDisabled] = useState(false);
  const [emailDisabled, setEmailDisabled] = useState(false);
  const [letterEmailsDisabled, setLetterEmailsDisabled] = useState(false);
  const [readingDigestDisabled, setReadingDigestDisabled] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  // A failed load must not look like "everything is off": the toggles would
  // show the wrong state and the next save would write it back.
  const [stampSound, setStampSound] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [saveError, setSaveError] = useState(false);

  const push = usePushSubscription();
  // Inside the Inkwell app the phone's own notifications are used, not the
  // browser's (which a WebView doesn't have).
  const [app, setApp] = useState(false);
  useEffect(() => setApp(inApp()), []);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/me");
        if (!res.ok) {
          setLoadError(true);
          return;
        }
        const { data } = await res.json();
        setSoundsMuted(!!data.settings?.notification_sounds_muted);
        setStampSound(!!data.settings?.stamp_sound);
        setAutoMarkRead(!!data.settings?.auto_mark_notifications_read);
        setHideBadges(!!data.settings?.hide_notification_badges);
        setPopupsDisabled(!!data.settings?.notification_popups_disabled);
        setNewEntryNoticesDisabled(!!data.settings?.new_entry_notices_disabled);
        setFirstEntryNotices(!!data.settings?.first_entry_notices);
        setPushDisabled(!!data.settings?.push_notifications_disabled);
        setEmailDisabled(!!data.settings?.email_notifications_disabled);
        setLetterEmailsDisabled(!!data.settings?.letter_emails_disabled);
        setReadingDigestDisabled(!!data.settings?.reading_digest_disabled);
      } catch {
        setLoadError(true);
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  const toggleSetting = async (
    key: string,
    value: boolean,
    setter: (v: boolean) => void
  ) => {
    setter(value);
    setSaving(true);
    setSaveError(false);
    try {
      const res = await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings: { [key]: value } }),
      });
      // fetch doesn't throw on HTTP errors, so a rejected save used to leave
      // the toggle showing the value that was never stored.
      if (!res.ok) {
        setter(!value);
        setSaveError(true);
      }
    } catch {
      setter(!value);
      setSaveError(true);
    } finally {
      setSaving(false);
    }
  };

  if (!loaded) return null;

  if (loadError) {
    return (
      <div
        className="rounded-xl border p-5 mt-6"
        style={{ borderColor: "var(--border)", background: "var(--surface)" }}
      >
        <h3
          className="text-base font-semibold mb-3"
          style={{ fontFamily: "var(--font-lora, Georgia, serif)" }}
        >
          Notifications
        </h3>
        <p className="text-sm" style={{ color: "var(--danger, #dc2626)" }}>
          Couldn&apos;t load your notification settings. Reload the page to try again. Nothing has been changed.
        </p>
      </div>
    );
  }

  return (
    <>
      {saveError && (
        <p
          className="text-sm mt-6 rounded-xl border p-4"
          style={{
            borderColor: "var(--danger, #dc2626)",
            color: "var(--danger, #dc2626)",
            background: "var(--surface)",
          }}
        >
          Couldn&apos;t save that change. It has been put back the way it was — please try again.
        </p>
      )}

      {/* Email Notifications */}
      <div
        className="rounded-xl border p-5 mt-6"
        style={{ borderColor: "var(--border)", background: "var(--surface)" }}
      >
        <h3
          className="text-base font-semibold mb-3"
          style={{ fontFamily: "var(--font-lora, Georgia, serif)" }}
        >
          Email Notifications
        </h3>

        <div className="flex items-center justify-between">
          <div>
            <span className="text-sm font-medium">
              {emailDisabled ? "Email notifications disabled" : "Email notifications enabled"}
            </span>
            <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>
              Receive an email when someone comments on your entries, replies to your comments, @mentions you, or sends you a letter you haven&apos;t read.
            </p>
          </div>
          <button
            onClick={() => toggleSetting("email_notifications_disabled", !emailDisabled, setEmailDisabled)}
            disabled={saving}
            className="px-4 py-1.5 rounded-full text-sm font-medium transition-colors shrink-0 ml-4"
            style={{
              background: emailDisabled ? "var(--accent)" : "var(--surface-hover, var(--border))",
              color: emailDisabled ? "white" : "var(--foreground)",
              opacity: saving ? 0.6 : 1,
            }}
          >
            {saving ? "..." : emailDisabled ? "Enable" : "Disable"}
          </button>
        </div>

        {!emailDisabled && (
          <div className="flex items-center justify-between mt-4 pt-4 border-t" style={{ borderColor: "var(--border)" }}>
            <div>
              <span className="text-sm font-medium">Letters</span>
              <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>
                If a letter is still unread after ten minutes, we email you once to say who it&apos;s from.
                The email never includes what the letter says.
              </p>
            </div>
            <button
              onClick={() => toggleSetting("letter_emails_disabled", !letterEmailsDisabled, setLetterEmailsDisabled)}
              disabled={saving}
              className="px-4 py-1.5 rounded-full text-sm font-medium transition-colors shrink-0 ml-4"
              style={{
                background: letterEmailsDisabled ? "var(--accent)" : "var(--surface-hover, var(--border))",
                color: letterEmailsDisabled ? "white" : "var(--foreground)",
                opacity: saving ? 0.6 : 1,
              }}
              aria-label={letterEmailsDisabled ? "Turn on letter emails" : "Turn off letter emails"}
            >
              {saving ? "..." : letterEmailsDisabled ? "Turn on" : "Turn off"}
            </button>
          </div>
        )}

        {!emailDisabled && (
          <div className="flex items-center justify-between mt-4 pt-4 border-t" style={{ borderColor: "var(--border)" }}>
            <div>
              <span className="text-sm font-medium">What the people you follow wrote</span>
              <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>
                One email on Sundays with the week&apos;s new entries from writers you follow: titles and
                opening lines, with a link to read the rest. Only sent when someone you follow wrote something.
              </p>
            </div>
            <button
              onClick={() => toggleSetting("reading_digest_disabled", !readingDigestDisabled, setReadingDigestDisabled)}
              disabled={saving}
              className="px-4 py-1.5 rounded-full text-sm font-medium transition-colors shrink-0 ml-4"
              style={{
                background: readingDigestDisabled ? "var(--accent)" : "var(--surface-hover, var(--border))",
                color: readingDigestDisabled ? "white" : "var(--foreground)",
                opacity: saving ? 0.6 : 1,
              }}
              aria-label={readingDigestDisabled ? "Turn on the weekly email" : "Turn off the weekly email"}
            >
              {saving ? "..." : readingDigestDisabled ? "Turn on" : "Turn off"}
            </button>
          </div>
        )}
      </div>

      {/* Push Notifications */}
      <div
        className="rounded-xl border p-5 mt-6"
        style={{ borderColor: "var(--border)", background: "var(--surface)" }}
      >
        <h3
          className="text-base font-semibold mb-3"
          style={{ fontFamily: "var(--font-lora, Georgia, serif)" }}
        >
          Push Notifications
        </h3>

        {app ? (
          <div className="space-y-4">
            <p className="text-sm" style={{ color: "var(--muted)" }}>
              This phone gets notifications from the Inkwell app. To turn them on or off, open
              Android&apos;s <strong>Settings → Apps → Inkwell → Notifications</strong>.
            </p>
            <label
              className="flex items-start gap-3 cursor-pointer pt-3"
              style={{ opacity: saving ? 0.6 : 1, borderTop: "1px solid var(--border)" }}
            >
              <input
                type="checkbox"
                checked={pushDisabled}
                onChange={(e) => toggleSetting("push_notifications_disabled", e.target.checked, setPushDisabled)}
                disabled={saving}
                className="mt-0.5"
              />
              <div>
                <span className="text-sm font-medium">Pause all push notifications</span>
                <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>
                  Stop notifications on this phone and every browser you&apos;ve turned them on in, until you untick this.
                </p>
              </div>
            </label>
          </div>
        ) : !push.supported ? (
          <p className="text-sm" style={{ color: "var(--muted)" }}>
            Push notifications are not supported in this browser.
          </p>
        ) : push.permission === "denied" ? (
          <p className="text-sm" style={{ color: "var(--muted)" }}>
            Notifications are blocked by your browser. To enable them, update
            your browser&apos;s notification settings for this site.
          </p>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-sm font-medium">
                  {push.subscribed ? "Push notifications enabled" : "Enable push notifications"}
                </span>
                <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>
                  Get notified about comments, mentions, pen pal requests, and letters even when Inkwell isn&apos;t open.
                </p>
              </div>
              <button
                onClick={push.subscribed ? push.unsubscribe : push.subscribe}
                disabled={push.loading}
                className="px-4 py-1.5 rounded-full text-sm font-medium transition-colors shrink-0 ml-4"
                style={{
                  background: push.subscribed ? "var(--surface-hover, var(--border))" : "var(--accent)",
                  color: push.subscribed ? "var(--foreground)" : "white",
                  opacity: push.loading ? 0.6 : 1,
                }}
              >
                {push.loading ? "..." : push.subscribed ? "Disable" : "Enable"}
              </button>
            </div>

            {push.subscribed && (
              <label
                className="flex items-start gap-3 cursor-pointer pt-3"
                style={{
                  opacity: saving ? 0.6 : 1,
                  borderTop: "1px solid var(--border)",
                }}
              >
                <input
                  type="checkbox"
                  checked={pushDisabled}
                  onChange={(e) =>
                    toggleSetting("push_notifications_disabled", e.target.checked, setPushDisabled)
                  }
                  disabled={saving}
                  className="mt-0.5"
                />
                <div>
                  <span className="text-sm font-medium">Pause all push notifications</span>
                  <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>
                    Temporarily stop push notifications on all your devices without unsubscribing.
                  </p>
                </div>
              </label>
            )}
          </div>
        )}
      </div>

      {/* In-App Notifications */}
      <div
        className="rounded-xl border p-5 mt-6"
        style={{ borderColor: "var(--border)", background: "var(--surface)" }}
      >
        <h3
          className="text-base font-semibold mb-3"
          style={{ fontFamily: "var(--font-lora, Georgia, serif)" }}
        >
          In-App Notifications
        </h3>

        <label
          className="flex items-start gap-3 cursor-pointer mb-4"
          style={{ opacity: saving ? 0.6 : 1 }}
        >
          <input
            type="checkbox"
            checked={!newEntryNoticesDisabled}
            onChange={(e) => toggleSetting("new_entry_notices_disabled", !e.target.checked, setNewEntryNoticesDisabled)}
            disabled={saving}
            className="mt-0.5"
          />
          <div>
            <span className="text-sm font-medium">Tell me when someone I follow publishes</span>
            <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>
              A notice here on Inkwell when a writer you follow publishes a new entry (never by email or push). If they publish more than one in a day, it&apos;s still one notice.
            </p>
          </div>
        </label>

        <label
          className="flex items-start gap-3 cursor-pointer mb-4"
          style={{ opacity: saving ? 0.6 : 1 }}
        >
          <input
            type="checkbox"
            checked={firstEntryNotices}
            onChange={(e) => toggleSetting("first_entry_notices", e.target.checked, setFirstEntryNotices)}
            disabled={saving}
            className="mt-0.5"
          />
          <div>
            <span className="text-sm font-medium">Tell me when a new writer posts their first entry</span>
            <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>
              For people who like to welcome newcomers. A notice here (and a push notification, if you&apos;ve turned those on) when someone new to Inkwell publishes their first entry.
            </p>
          </div>
        </label>

        <label
          className="flex items-start gap-3 cursor-pointer"
          style={{ opacity: saving ? 0.6 : 1 }}
        >
          <input
            type="checkbox"
            checked={soundsMuted}
            onChange={(e) => toggleSetting("notification_sounds_muted", e.target.checked, setSoundsMuted)}
            disabled={saving}
            className="mt-0.5"
          />
          <div>
            <span className="text-sm font-medium">Mute notification sounds</span>
            <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>
              When enabled, Inkwell won&apos;t play a sound when new notifications or letters arrive.
            </p>
            <div className="flex gap-3 mt-2">
              <button
                type="button"
                onClick={(e) => { e.preventDefault(); previewChime("notification"); }}
                className="text-xs underline"
                style={{ color: "var(--accent)" }}
              >
                Play the notification sound
              </button>
              <button
                type="button"
                onClick={(e) => { e.preventDefault(); previewChime("letter"); }}
                className="text-xs underline"
                style={{ color: "var(--accent)" }}
              >
                Play the letter sound
              </button>
            </div>
          </div>
        </label>

        <label
          className="flex items-start gap-3 cursor-pointer mt-4"
          style={{ opacity: saving ? 0.6 : 1 }}
        >
          <input
            type="checkbox"
            checked={stampSound}
            onChange={(e) => {
              setStampSoundPreference(e.target.checked);
              toggleSetting("stamp_sound", e.target.checked, (v) => {
                setStampSound(v);
                setStampSoundPreference(v);
              });
            }}
            disabled={saving}
            className="mt-0.5"
          />
          <div>
            <span className="text-sm font-medium">Play a soft sound when I send a stamp</span>
            <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>
              A quiet thunk as the stamp comes down. Off unless you turn it on.
            </p>
            <button
              type="button"
              onClick={(e) => { e.preventDefault(); playStampThunk(); }}
              className="text-xs underline mt-2"
              style={{ color: "var(--accent)" }}
            >
              Play the stamp sound
            </button>
          </div>
        </label>

        <label
          className="flex items-start gap-3 cursor-pointer mt-4"
          style={{ opacity: saving ? 0.6 : 1 }}
        >
          <input
            type="checkbox"
            checked={!popupsDisabled}
            onChange={(e) => toggleSetting("notification_popups_disabled", !e.target.checked, setPopupsDisabled)}
            disabled={saving}
            className="mt-0.5"
          />
          <div>
            <span className="text-sm font-medium">Show pop-ups for new notifications</span>
            <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>
              A small card appears in the corner when someone comments, stamps, follows or writes to you while you&apos;re on Inkwell.
            </p>
          </div>
        </label>

        <label
          className="flex items-start gap-3 cursor-pointer mt-4"
          style={{ opacity: saving ? 0.6 : 1 }}
        >
          <input
            type="checkbox"
            checked={autoMarkRead}
            onChange={(e) => toggleSetting("auto_mark_notifications_read", e.target.checked, setAutoMarkRead)}
            disabled={saving}
            className="mt-0.5"
          />
          <div>
            <span className="text-sm font-medium">Auto-mark notifications as read</span>
            <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>
              Automatically mark all notifications as read when you open the Notifications page.
            </p>
          </div>
        </label>

        <label
          className="flex items-start gap-3 cursor-pointer mt-4"
          style={{ opacity: saving ? 0.6 : 1 }}
        >
          <input
            type="checkbox"
            checked={hideBadges}
            onChange={(e) => toggleSetting("hide_notification_badges", e.target.checked, setHideBadges)}
            disabled={saving}
            className="mt-0.5"
          />
          <div>
            <span className="text-sm font-medium">Hide notification badges</span>
            <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>
              Hide unread count badges in the sidebar, tab title, and favicon. Notifications are still accessible on the Notifications page.
            </p>
          </div>
        </label>
      </div>
    </>
  );
}
