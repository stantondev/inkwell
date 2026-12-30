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

/**
 * Where people post a video. No website can hand a video file to another website, so on a computer each of
 * these saves the file, copies the caption and opens the place where that site takes a new post. (On a phone
 * the Share button does the whole job: every app that takes video is in the phone's own list.)
 * `how` finishes the sentence "Instagram is opening in a new tab: …".
 */
const PLACES: { id: string; label: string; href: (caption: string) => string; how: string }[] = [
  { id: "instagram", label: "Instagram", href: () => "https://www.instagram.com/", how: "press Create, then Post, and choose the video" },
  { id: "facebook", label: "Facebook", href: () => "https://www.facebook.com/", how: "start a post, press Photo/video, and choose the video" },
  { id: "tiktok", label: "TikTok", href: () => "https://www.tiktok.com/upload", how: "choose the video on the upload page" },
  { id: "youtube", label: "YouTube", href: () => "https://www.youtube.com/upload", how: "choose the video. One this short and upright becomes a Short" },
  { id: "threads", label: "Threads", href: (c) => `https://www.threads.com/intent/post?text=${encodeURIComponent(c)}`, how: "your caption is already in the post, so attach the video" },
  { id: "bluesky", label: "Bluesky", href: (c) => `https://bsky.app/intent/compose?text=${encodeURIComponent(c)}`, how: "your caption is already in the post, so attach the video" },
  { id: "x", label: "X", href: (c) => `https://x.com/intent/tweet?text=${encodeURIComponent(c)}`, how: "your caption is already in the post, so attach the video" },
  { id: "mastodon", label: "Mastodon", href: (c) => `https://mastodonshare.com/?text=${encodeURIComponent(c)}`, how: "pick your server, then attach the video" },
];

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
  const { host, url: siteAddress } = getSite();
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
  /** The place just opened, and whether that press was the one that saved the file. */
  const [posting, setPosting] = useState<{ label: string; how: string; saved: boolean } | null>(null);
  const saved = useRef(false);

  const supported = typeof window !== "undefined" && videoType() != null;
  // Inside the app there is no way to save a file, so sharing has to be possible or there's no point making one.
  const canShareFiles = typeof navigator !== "undefined" && typeof navigator.canShare === "function";
  const caption = `${trio ? `My sky has a name: ${trio.name}. ` : ""}Find yours at ${host}/chart`;
  // The same words with the full address, so the sites that take a caption turn it into a link.
  const captionWithLink = `${trio ? `My sky has a name: ${trio.name}. ` : ""}Find yours at ${siteAddress}/chart`;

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
    // The words are drawn once, before recording, so the font has to be there first, for every letter used.
    const letters = shots.map((shot) => `${shot.title} ${shot.text}`).join(" ") + host;
    await document.fonts.load(`600 72px ${fonts.serif}`, letters).catch(() => {});
    // A phone left alone dims and locks in less time than the video takes, which would stop the recording.
    const awake = "wakeLock" in navigator ? await navigator.wakeLock.request("screen").catch(() => null) : null;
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
      saved.current = false;
      setPosting(null);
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
      void awake?.release().catch(() => {});
    }
  }

  const canSend = !!video && typeof navigator !== "undefined" && !!navigator.canShare?.({ files: [video.file] });
  // A phone's Share list already holds every app that takes video. A computer's doesn't, so there the places are named.
  const onPhone = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
  const namePlaces = !inApp && !(onPhone && canSend);

  async function send() {
    if (!video) return;
    try {
      await navigator.share({ files: [video.file], text: caption });
    } catch {
      // Closing the share sheet isn't an error.
    }
  }

  /** Runs as a place's link is followed: the file goes to Downloads (once) and the caption to the clipboard. */
  function prepare(place: (typeof PLACES)[number]) {
    if (!video) return;
    void navigator.clipboard?.writeText(captionWithLink).catch(() => {});
    const first = !saved.current;
    if (first) {
      const link = document.createElement("a");
      link.href = video.url;
      link.download = video.file.name;
      link.click();
      saved.current = true;
    }
    setPosting({ label: place.label, how: place.how, saved: first });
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
    <div className={styles.shareFilm} role="dialog" aria-modal="true" aria-label="Share your sky">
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
          <h2>Share your sky</h2>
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
                  <p className={styles.shareFine}>
                It records as it plays, so it takes {seconds} seconds. Keep this window in front. Then post it on Instagram,
                Facebook, TikTok or anywhere else that takes video.
              </p>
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
              {onPhone && canSend && (
                <p className={styles.shareFine}>
                  Share opens your phone&apos;s own list. Instagram, Facebook, TikTok, Messages and the rest of your apps are in it.
                </p>
              )}
              {namePlaces && (
                <>
                  <h3 className={styles.sharePlacesHead}>Post it on</h3>
                  <div className={styles.sharePlaces}>
                    {PLACES.map((place) => (
                      <a
                        key={place.id}
                        href={place.href(captionWithLink)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.sharePlace}
                        onClick={() => prepare(place)}
                      >
                        {place.label}
                      </a>
                    ))}
                  </div>
                  <p className={posting ? styles.shareNote : styles.shareFine} aria-live="polite">
                    {posting ? (
                      <>
                        {posting.saved ? "The video is saved to your Downloads" : "The video is already in your Downloads"} as{" "}
                        <strong>{video.file.name}</strong>, and the caption is copied. {posting.label} is opening in a new
                        tab: {posting.how}.
                      </>
                    ) : (
                      "Each one saves the video, copies the caption and opens that site, ready for you to add the video. No website is allowed to put a video into another site for you."
                    )}
                  </p>
                </>
              )}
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
