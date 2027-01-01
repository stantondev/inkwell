"use client";

/**
 * The Inkwell Theme: a small play button, in the corner of the welcome letter
 * and in the top bar of the New Year page. Each page passes its own stylesheet
 * (`song`, `songBtn`, `songDisc`, `songTrack`, `songDone`, `songTitle`,
 * `songBars`, `songNote`), so it takes on that page's colours and place.
 *
 * It never plays by itself, and nothing is downloaded until someone presses it
 * (`preload="none"`). The file is streamed from /site-audio, which the
 * middleware leaves alone; a hyphen can't be in a username, so that address can
 * never belong to a member.
 */

import { useEffect, useRef, useState } from "react";
import { trackFeature } from "@/lib/usage";

const TITLE = "The Inkwell Theme";
const SRC = "/site-audio/inkwell-theme.m4a";

type State = "idle" | "loading" | "playing" | "paused" | "error";

interface Props {
  styles: Record<string, string>;
  /** Sit higher, clear of the app's tab bar. */
  lift?: boolean;
  /** Phones show only the round button. */
  small?: boolean;
}

export function ThemeSong({ styles, lift = false, small = false }: Props) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [state, setState] = useState<State>("idle");
  // Once the reader is on their way down, phones show only the round button.
  const [away, setAway] = useState(false);

  useEffect(() => {
    const look = () => setAway(window.scrollY > 90);
    look();
    window.addEventListener("scroll", look, { passive: true });
    return () => window.removeEventListener("scroll", look);
  }, []);

  // Leaving the page stops the music.
  useEffect(() => {
    const audio = audioRef.current;
    return () => {
      audio?.pause();
      if ("mediaSession" in navigator) navigator.mediaSession.metadata = null;
    };
  }, []);

  const press = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (state === "playing" || state === "loading") {
      audio.pause();
      setState("paused");
      return;
    }
    if (state === "error") audio.load();
    setState("loading");
    trackFeature("theme_song");
    audio.play().catch((err: unknown) => {
      // Pausing before it has started rejects with AbortError: not a failure.
      if (err instanceof DOMException && err.name === "AbortError") return;
      setState("error");
    });
  };

  const onPlaying = () => {
    setState("playing");
    if ("mediaSession" in navigator && "MediaMetadata" in window) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: TITLE,
        artwork: [{ src: "/icons/icon-512x512.png", sizes: "512x512", type: "image/png" }],
      });
    }
  };

  const onTime = () => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(audio.duration) || audio.duration === 0) return;
    buttonRef.current?.style.setProperty("--done", (audio.currentTime / audio.duration).toFixed(4));
  };

  const active = state === "playing" || state === "loading";

  return (
    <div className={styles.song} data-lift={lift ? "1" : undefined}>
      <button
        ref={buttonRef}
        type="button"
        className={styles.songBtn}
        data-state={state}
        data-away={away || small ? "1" : undefined}
        onClick={press}
        aria-label={`${active ? "Pause" : "Play"} ${TITLE}`}
      >
        <span className={styles.songDisc} aria-hidden="true">
          <svg viewBox="0 0 36 36">
            <circle className={styles.songTrack} cx="18" cy="18" r="16" />
            <circle className={styles.songDone} cx="18" cy="18" r="16" pathLength={1} />
            {active ? (
              <path d="M13.6 12h3.1v12h-3.1zM19.3 12h3.1v12h-3.1z" fill="currentColor" />
            ) : (
              <path d="M14.4 11.6v12.8l10.4-6.4z" fill="currentColor" />
            )}
          </svg>
        </span>
        <span className={styles.songTitle}>{TITLE}</span>
        <span className={styles.songBars} aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      </button>
      <span className={styles.songNote} role="status">
        {state === "error" ? "It didn’t load. Press play to try again." : ""}
      </span>
      <audio
        ref={audioRef}
        src={SRC}
        preload="none"
        onPlaying={onPlaying}
        onWaiting={() => setState((s) => (s === "playing" ? "loading" : s))}
        onPause={() => setState((s) => (s === "playing" || s === "loading" ? "paused" : s))}
        onEnded={() => {
          setState("idle");
          buttonRef.current?.style.setProperty("--done", "0");
        }}
        onTimeUpdate={onTime}
        onError={() => setState("error")}
      />
    </div>
  );
}
