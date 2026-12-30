"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { StoredChart } from "@/lib/astro/chart";
import type { ChartReading } from "@/lib/astro/read";
import type { Named } from "@/lib/astro/words/trios/types";
import { getSite } from "@/lib/site";
import { useInApp } from "@/lib/use-in-app";
import { trackFeature } from "@/lib/usage";
import { drawPoster, recordFilm, shareScript, videoLength, videoType, VIDEO_HEIGHT, VIDEO_WIDTH } from "./sky/film-export";
import { FilmSound } from "./sky/film-sound";
import styles from "./chart.module.css";

interface Props {
  chart: StoredChart;
  reading: ChartReading;
  trio: Named | null;
  onClose: () => void;
}

/** The page's own serif, so the video's words match the site. */
function videoFonts() {
  const lora = getComputedStyle(document.body).getPropertyValue("--font-lora").trim();
  return {
    serif: `${lora ? `${lora}, ` : ""}Georgia, serif`,
    sans: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  };
}

/** Makes the film into a video file the member can post or send. */
export function ChartFilmShare({ chart, reading, trio, onClose }: Props) {
  const host = getSite().host;
  const inApp = useInApp();
  const shots = useMemo(() => shareScript(reading, trio, host), [reading, trio, host]);
  const seconds = Math.round(videoLength(shots));
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const stopper = useRef<AbortController | null>(null);
  const sound = useRef<FilmSound | null>(null);
  const [phase, setPhase] = useState<"ready" | "making" | "done" | "failed">("ready");
  const [music, setMusic] = useState(true);
  const [video, setVideo] = useState<{ url: string; file: File; ext: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [why, setWhy] = useState("");

  const supported = typeof window !== "undefined" && videoType() != null;
  // Inside the app there is no way to save a file, so sharing has to be possible or there's no point making one.
  const canShareFiles = typeof navigator !== "undefined" && typeof navigator.canShare === "function";
  const caption = `${trio ? `My sky has a name: ${trio.name}. ` : ""}Find yours at ${host}/chart`;

  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } };
    window.addEventListener("keydown", onKey, true);
    return () => {
      document.body.style.overflow = before;
      window.removeEventListener("keydown", onKey, true);
      stopper.current?.abort();
      sound.current?.stop();
    };
  }, [onClose]);

  useEffect(() => () => { if (video) URL.revokeObjectURL(video.url); }, [video]);

  // Before anything is recorded the screen shows the name card, so it's clear what the video will be.
  useEffect(() => {
    if (phase !== "ready") return;
    let live = true;
    const fonts = videoFonts();
    const draw = () => { if (live && canvasRef.current) drawPoster(canvasRef.current, chart, shots, host, fonts); };
    draw();
    void document.fonts.load(`600 72px ${fonts.serif}`).then(draw, () => {});
    return () => { live = false; };
  }, [phase, chart, shots, host]);

  async function make() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // The score has to start inside the press that asked for it, or the browser keeps it silent.
    sound.current?.stop();
    sound.current = null;
    if (music) {
      sound.current = new FilmSound();
      sound.current.start(reading.byKey.get("sun")!.sign, { record: true });
    }
    setPhase("making");
    setVideo(null);
    const fonts = videoFonts();
    await document.fonts.load(`600 72px ${fonts.serif}`).catch(() => {});
    stopper.current = new AbortController();
    try {
      const { blob, ext } = await recordFilm({
        canvas, chart, shots, host, fonts, sound: sound.current,
        onProgress: (done) => { if (barRef.current) barRef.current.style.transform = `scaleX(${done})`; },
        signal: stopper.current.signal,
      });
      const slug = (trio?.name ?? "my sky").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const file = new File([blob], `${slug}-inkwell.${ext}`, { type: blob.type });
      setVideo({ url: URL.createObjectURL(blob), file, ext });
      setPhase("done");
      trackFeature("chart_film_share");
    } catch (error) {
      if ((error as Error).name === "AbortError") { setPhase("ready"); }
      else {
        setWhy((error as Error).message === "unsupported" ? "This browser can't record video. Safari and recent versions of Chrome can." : "The video didn't finish. Keep this window in front while it's made, then try again.");
        setPhase("failed");
      }
    } finally {
      sound.current?.stop();
      sound.current = null;
    }
  }

  const canSend = !!video && typeof navigator !== "undefined" && !!navigator.canShare?.({ files: [video.file] });

  async function send() {
    if (!video) return;
    try {
      await navigator.share({ files: [video.file], text: caption });
    } catch {
      // Closing the share sheet isn't an error.
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(caption);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  if (typeof document === "undefined") return null;

  return createPortal(
    <div className={styles.shareFilm} role="dialog" aria-modal="true" aria-label="Share your film">
      <div className={styles.shareBox}>
        <div className={styles.shareScreen}>
          <canvas
            ref={canvasRef}
            width={VIDEO_WIDTH}
            height={VIDEO_HEIGHT}
            className={styles.shareCanvas}
            style={{ display: phase === "done" ? "none" : "block" }}
            aria-hidden="true"
          />
          {phase === "done" && video && (
            <video className={styles.shareCanvas} src={video.url} controls playsInline loop autoPlay muted />
          )}
          {phase === "making" && <div className={styles.shareBar}><span ref={barRef} /></div>}
        </div>

        <div className={styles.shareSide}>
          <h2>Share your film</h2>
          {phase === "ready" && (
            <>
              <p>
                A {seconds}-second video of your sky, upright like a story: your Sun, Moon{reading.byKey.has("asc") ? " and rising sign" : ""},
                {trio ? <> your name, <strong>{trio.name}</strong>,</> : null} and where to make one.
              </p>
              <p className={styles.shareFine}>
                It is made here on your device and goes nowhere until you send it. It shows your signs and where your
                planets stood, not your birth date in words, though someone who reads charts could work out roughly
                when you were born.
              </p>
              {inApp && !canShareFiles ? (
                <p className={styles.shareNote}>
                  The Inkwell app can&apos;t save videos yet. Open {host}/chart in your phone&apos;s browser to make and save
                  yours.
                </p>
              ) : !supported ? (
                <p className={styles.shareNote}>This browser can&apos;t record video. Safari and recent versions of Chrome can.</p>
              ) : (
                <>
                  <label className={styles.shareCheck}>
                    <input type="checkbox" checked={music} onChange={(e) => setMusic(e.target.checked)} /> With the music
                  </label>
                  <div className={styles.shareActions}>
                    <button type="button" className={styles.filmPrimary} onClick={make}>Make my video</button>
                  </div>
                  <p className={styles.shareFine}>It records as it plays, so it takes {seconds} seconds. Keep this window in front.</p>
                </>
              )}
            </>
          )}
          {phase === "making" && (
            <>
              <p>Recording your sky. This takes {seconds} seconds; keep this window in front.</p>
              <div className={styles.shareActions}>
                <button type="button" className={styles.filmSecondary} onClick={() => stopper.current?.abort()}>Stop</button>
              </div>
            </>
          )}
          {phase === "done" && video && (
            <>
              <p>Your video is ready.</p>
              <div className={styles.shareActions}>
                {canSend && <button type="button" className={styles.filmPrimary} onClick={send}>Share</button>}
                {!inApp && (
                  <a className={canSend ? styles.filmSecondary : styles.filmPrimary} href={video.url} download={video.file.name}>Save the video</a>
                )}
                <button type="button" className={styles.filmSecondary} onClick={copy}>{copied ? "Copied" : "Copy a caption"}</button>
              </div>
              <p className={styles.shareCaption}>{caption}</p>
              {video.ext === "webm" && (
                <p className={styles.shareFine}>
                  This browser saves WebM video, which some apps won&apos;t accept. Safari and recent versions of Chrome save MP4.
                </p>
              )}
              <button type="button" className={styles.shareLink} onClick={() => setPhase("ready")}>Make it again</button>
            </>
          )}
          {phase === "failed" && (
            <>
              <p className={styles.shareNote}>{why}</p>
              <div className={styles.shareActions}>
                <button type="button" className={styles.filmPrimary} onClick={() => setPhase("ready")}>Try again</button>
              </div>
            </>
          )}
          <button type="button" className={styles.shareClose} onClick={onClose}>Close</button>
        </div>
      </div>
    </div>,
    document.body
  );
}
