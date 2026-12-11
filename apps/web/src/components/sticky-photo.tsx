"use client";

import { useState } from "react";
import { PhotoLightbox } from "@/components/photo-lightbox";
import { stickyTilt } from "@/lib/stickies";

interface StickyPhotoProps {
  /** The sticky's id: gives the print its own small, stable tilt. */
  stickyId: string;
  imageId: string;
  alt?: string | null;
  /** "feed" and "board" show a small print; "page" shows the whole picture. */
  variant: "feed" | "board" | "page";
  /** The sticky has no words: the print stands by itself instead of beside them. */
  solo?: boolean;
}

/**
 * The photo on a sticky, drawn as a little print taped to the note. In the
 * feed and on the corkboard it's a small square snapshot, so the note keeps
 * its shape whatever the picture's size; on the sticky's own page it's the
 * whole picture, and opens full screen.
 */
export function StickyPhoto({ stickyId, imageId, alt, variant, solo = false }: StickyPhotoProps) {
  const [zoomed, setZoomed] = useState(false);
  const src = `/api/images/${imageId}`;
  const style = { "--photo-tilt": `${stickyTilt(`${stickyId}:photo`) * 2}deg` } as React.CSSProperties;
  const className = `sticky-photo sticky-photo--${variant}${solo ? " sticky-photo--solo" : ""}`;

  if (variant !== "page") {
    return (
      <figure className={className} style={style}>
        <span className="sticky-photo-tape" aria-hidden="true" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt ?? ""} loading="lazy" decoding="async" draggable={false} />
      </figure>
    );
  }

  return (
    <figure className={className} style={style}>
      <span className="sticky-photo-tape" aria-hidden="true" />
      <button
        type="button"
        className="sticky-photo-open"
        onClick={() => setZoomed(true)}
        aria-label={alt ? `View the picture full screen: ${alt}` : "View the picture full screen"}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt ?? ""} decoding="async" />
      </button>
      {zoomed && (
        <PhotoLightbox photos={[{ imageId, caption: "", alt: alt ?? "" }]} initialIndex={0} onClose={() => setZoomed(false)} />
      )}
    </figure>
  );
}
