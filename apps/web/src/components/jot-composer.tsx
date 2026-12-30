"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMentionAutocomplete } from "@/hooks/use-mention-autocomplete";
import { MentionDropdown } from "@/components/mention-dropdown";
import { useCloseOnOutsideClick, useMovableBox } from "@/hooks/use-movable-box";
import { OPEN_JOT_EVENT, STICKY_COLORS, STICKY_MAX_CHARS, type JotAbout, type StickyColor } from "@/lib/stickies";

/** Sent with OPEN_JOT_EVENT to edit an existing sticky instead of writing a new one. */
export interface JotEditDetail {
  id?: string;
  body_html?: string;
  /** Start a new sticky with this text instead (shared into Inkwell). */
  text?: string;
  /** Start a new sticky about this (a part of the writer's birth chart): a hint above the note. */
  about?: JotAbout;
  sticky_color?: string | null;
  privacy?: string;
  /** The sticky's photo (the entry's cover image) and its description. */
  image_id?: string | null;
  image_alt?: string | null;
}

/** The picture on the sticky being written: uploaded (`id`) or on its way. */
interface JotPhoto {
  id: string | null;
  /** What to show in the composer: the uploaded picture, or the local file while it uploads. */
  preview: string;
}

const PHOTO_TYPES = "image/png,image/jpeg,image/gif,image/webp,image/avif";
const ALT_MAX = 1500;

/** Window event fired after a sticky is posted or edited; detail is the API entry. */
export const STICKY_SAVED_EVENT = "inkwell-sticky-saved";

const PRIVACY_OPTIONS = [
  { id: "public", label: "Everyone" },
  { id: "friends_only", label: "Pen pals" },
  { id: "private", label: "Only me" },
];

/**
 * Turn a sticky's HTML back into the text its writer typed: paragraphs and
 * line breaks back to newlines, links back to their full URL (the page shows
 * a shortened one), hashtags and mentions back to #tag / @name.
 */
function htmlToText(html: string): string {
  if (typeof window === "undefined") return "";
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc.querySelectorAll("br").forEach((br) => br.replaceWith("\n"));
  doc.querySelectorAll("a").forEach((a) => {
    const cls = a.getAttribute("class") || "";
    const text = cls.includes("hashtag") || cls.includes("mention") ? a.textContent || "" : a.getAttribute("href") || a.textContent || "";
    a.replaceWith(text);
  });
  const paragraphs = Array.from(doc.querySelectorAll("p")).map((p) => p.textContent || "");
  return (paragraphs.length ? paragraphs.join("\n\n") : doc.body.textContent || "").trim();
}

/**
 * The Jot composer: a sticky note that opens over any page for writing a
 * short post. Mounted once in the app shell; opened with `openJot()` or by
 * dispatching OPEN_JOT_EVENT with a JotEditDetail to edit.
 */
export function JotComposer() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [color, setColor] = useState<StickyColor>("yellow");
  const [privacy, setPrivacy] = useState("public");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [posted, setPosted] = useState<{ href: string; edited: boolean } | null>(null);
  // What this sticky is about, when it was opened from somewhere that says (the birth chart page).
  const [about, setAbout] = useState<JotAbout | null>(null);
  const [mounted, setMounted] = useState(false);
  const [photo, setPhoto] = useState<JotPhoto | null>(null);
  const [alt, setAlt] = useState("");
  const [photoNote, setPhotoNote] = useState("");
  const [dropping, setDropping] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  // Only the newest upload may land: a second pick, or removing the picture, cancels the first.
  const uploadSeq = useRef(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => setMounted(true), []);

  const {
    mentionUsers,
    mentionIndex,
    showDropdown,
    handleMentionChange,
    handleMentionKeyDown,
    insertMention,
  } = useMentionAutocomplete({ textareaRef, text, setText });

  const clearPhoto = useCallback(() => {
    uploadSeq.current++;
    setPhoto((p) => {
      if (p?.preview.startsWith("blob:")) URL.revokeObjectURL(p.preview);
      return null;
    });
    setAlt("");
    setPhotoNote("");
  }, []);

  // Add (or swap in) a picture: show it at once, upload it behind.
  const addPhoto = useCallback(async (file: File | null | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setPhotoNote("Only pictures can go on a sticky.");
      return;
    }
    const seq = ++uploadSeq.current;
    const local = URL.createObjectURL(file);
    setPhotoNote("");
    setPhoto((p) => {
      if (p?.preview.startsWith("blob:")) URL.revokeObjectURL(p.preview);
      return { id: null, preview: local };
    });
    // Loaded on demand: the uploader shares a module with the entry editor's tools.
    const { uploadImageFile } = await import("@/lib/image-paste");
    const result = await uploadImageFile(file);
    if (seq !== uploadSeq.current) return;
    if (result.ok) {
      setPhoto({ id: result.id, preview: local });
    } else {
      URL.revokeObjectURL(local);
      setPhoto(null);
      setPhotoNote(result.message);
    }
  }, []);

  // Open (new or edit) from anywhere
  useEffect(() => {
    function onOpen(e: Event) {
      const detail = (e as CustomEvent<JotEditDetail | undefined>).detail;
      setError("");
      setPosted(null);
      setAbout(detail?.about ?? null);
      if (detail?.about && editing) {
        setEditing(null);
        setText("");
        clearPhoto();
      } else if (detail?.id) {
        setEditing(detail.id);
        setText(htmlToText(detail.body_html ?? ""));
        setColor((STICKY_COLORS.find((c) => c.id === detail.sticky_color)?.id ?? "yellow") as StickyColor);
        setPrivacy(detail.privacy && PRIVACY_OPTIONS.some((p) => p.id === detail.privacy) ? detail.privacy : "public");
        uploadSeq.current++;
        setPhoto(detail.image_id ? { id: detail.image_id, preview: `/api/images/${detail.image_id}` } : null);
        setAlt(detail.image_alt ?? "");
        setPhotoNote("");
      } else if (detail?.text) {
        setEditing(null);
        setText(detail.text.slice(0, STICKY_MAX_CHARS));
        if (editing) clearPhoto();
      } else if (editing) {
        // Leaving an edit: start a fresh sticky rather than reusing the old text
        setEditing(null);
        setText("");
        clearPhoto();
      }
      setOpen(true);
    }
    window.addEventListener(OPEN_JOT_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_JOT_EVENT, onOpen);
  }, [editing, clearPhoto]);

  // Focus the textarea when it opens. The page behind stays scrollable, and
  // the note can be picked up and moved, so you can see what you're writing about.
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => {
      const el = textareaRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      }
    }, 30);
    return () => clearTimeout(t);
  }, [open]);

  // Grow the note with the text (up to half the screen, then scroll)
  useEffect(() => {
    const el = textareaRef.current;
    if (!open || !el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, Math.round(window.innerHeight * 0.5))}px`;
  }, [text, open]);

  // Hide the "posted" note after a few seconds
  useEffect(() => {
    if (!posted) return;
    const t = setTimeout(() => setPosted(null), 6000);
    return () => clearTimeout(t);
  }, [posted]);

  const close = useCallback(() => {
    setOpen(false);
    setError("");
  }, []);

  const move = useMovableBox(open);
  useCloseOnOutsideClick([dialogRef], open, close);

  const length = text.trim().length;
  const over = length > STICKY_MAX_CHARS;
  const uploading = !!photo && !photo.id;
  const canPost = (length > 0 || !!photo?.id) && !over && !saving && !uploading;

  async function submit() {
    if (!canPost) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch(editing ? `/api/stickies/${editing}` : "/api/stickies", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          body: text,
          color,
          privacy,
          ...(about && !editing ? { writing_prompt: about.id } : {}),
          // An edit always says what the picture is now (null takes it off).
          ...(photo?.id ? { image_id: photo.id, image_alt: alt.trim() } : editing ? { image_id: null } : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Couldn't save your sticky. Try again.");
        return;
      }
      const entry = data.data;
      window.dispatchEvent(new CustomEvent(STICKY_SAVED_EVENT, { detail: { entry, edited: !!editing } }));
      setPosted({ href: `/${entry.author.username}/${entry.slug}`, edited: !!editing });
      setText("");
      setEditing(null);
      setAbout(null);
      clearPhoto();
      setOpen(false);
      router.refresh();
    } catch {
      setError("Couldn't reach Inkwell. Your sticky is still here; try again.");
    } finally {
      setSaving(false);
    }
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (handleMentionKeyDown(e)) return;
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      submit();
    }
  }

  // A picture pasted into the note (a screenshot, a copied photo) goes on it.
  function onPaste(e: React.ClipboardEvent<HTMLTextAreaElement>) {
    const file = Array.from(e.clipboardData?.files ?? []).find((f) => f.type.startsWith("image/"));
    if (!file) return;
    e.preventDefault();
    addPhoto(file);
  }

  function onDragOver(e: React.DragEvent<HTMLDivElement>) {
    if (!Array.from(e.dataTransfer?.types ?? []).includes("Files")) return;
    e.preventDefault();
    setDropping(true);
  }

  function onDrop(e: React.DragEvent<HTMLDivElement>) {
    if (!Array.from(e.dataTransfer?.types ?? []).includes("Files")) return;
    e.preventDefault();
    setDropping(false);
    const files = Array.from(e.dataTransfer.files ?? []);
    const file = files.find((f) => f.type.startsWith("image/"));
    if (file) addPhoto(file);
    else if (files.length > 0) setPhotoNote("Only pictures can go on a sticky.");
  }

  // Esc closes; Tab stays inside the note
  function onDialogKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape" && !showDropdown) {
      e.stopPropagation();
      close();
      return;
    }
    if (e.key === "Tab" && dialogRef.current) {
      const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
        'textarea, input:not([type="file"]), select, button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  if (!mounted) return null;

  return createPortal(
    <>
      {open && (
        <>
          <div className="jot-backdrop" aria-hidden="true" />
          <div className="jot-wrap">
            <div
              ref={dialogRef}
              className={`jot-dialog${move.dragging ? " is-dragging" : ""}${dropping ? " is-dropping" : ""}`}
              onDragOver={onDragOver}
              onDragLeave={() => setDropping(false)}
              onDrop={onDrop}
              style={{ translate: `${move.offset.x}px ${move.offset.y}px` }}
              onPointerDown={move.onPointerDown}
              role="dialog"
              aria-modal="true"
              aria-label={editing ? "Edit sticky" : "Jot a sticky"}
              onKeyDown={onDialogKeyDown}
            >
              <div className={`sticky-note sticky-note--${color}`}>
                <span className="sticky-note-tape" aria-hidden="true" />
                <div className="sticky-note-inner">
                  {about && !editing && (
                    <p className="jot-about">
                      <span className="jot-about-label">{about.label}</span>
                      {about.text}
                      <button type="button" className="jot-about-close" onClick={() => setAbout(null)} aria-label="Put the prompt away" title="Put the prompt away">
                        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M1.5 1.5l7 7M8.5 1.5l-7 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
                      </button>
                    </p>
                  )}
                  <div className="relative">
                    <textarea
                      ref={textareaRef}
                      className={`jot-textarea${photo ? " has-photo" : ""}`}
                      value={text}
                      onChange={handleMentionChange}
                      onKeyDown={onKeyDown}
                      onPaste={onPaste}
                      placeholder={photo ? "Say something about it (or don't)" : "What's on your mind?"}
                      aria-label="Sticky text"
                      maxLength={STICKY_MAX_CHARS + 200}
                    />
                    {showDropdown && (
                      <MentionDropdown users={mentionUsers} activeIndex={mentionIndex} onSelect={insertMention} position="below" />
                    )}
                  </div>

                  {photo && (
                    <div className="jot-photo">
                      <div className={`jot-photo-print${uploading ? " is-uploading" : ""}`}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={photo.preview} alt="" draggable={false} />
                        <button type="button" className="jot-photo-remove" onClick={clearPhoto} aria-label="Take the picture off" title="Take the picture off">
                          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M1.5 1.5l7 7M8.5 1.5l-7 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
                        </button>
                      </div>
                      <div className="jot-photo-side">
                        {uploading ? (
                          <span className="jot-photo-status" role="status">Adding your picture…</span>
                        ) : (
                          <>
                            <input
                              type="text"
                              className="jot-photo-alt"
                              value={alt}
                              onChange={(e) => setAlt(e.target.value.slice(0, ALT_MAX))}
                              placeholder="Describe it (optional)"
                              aria-label="Describe the picture for people who can't see it"
                            />
                            <span className="jot-photo-status">Shown small on the note, full size when it's opened.</span>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                  {photoNote && <p className="jot-error" role="alert">{photoNote}</p>}

                  <div className="jot-toolbar">
                    <input
                      ref={fileRef}
                      type="file"
                      accept={PHOTO_TYPES}
                      className="sr-only"
                      tabIndex={-1}
                      aria-hidden="true"
                      onChange={(e) => {
                        addPhoto(e.target.files?.[0]);
                        e.target.value = "";
                      }}
                    />
                    <button
                      type="button"
                      className="jot-photo-button"
                      onClick={() => fileRef.current?.click()}
                      aria-label={photo ? "Change the picture" : "Add a picture"}
                      title={photo ? "Change the picture" : "Add a picture"}
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect x="3" y="4.5" width="18" height="15" rx="2" />
                        <circle cx="8.5" cy="10" r="1.6" />
                        <path d="M21 15.5l-4.6-4.6a1 1 0 0 0-1.4 0L7 19" />
                      </svg>
                    </button>
                    <div className="jot-swatches" role="radiogroup" aria-label="Paper color">
                      {STICKY_COLORS.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          role="radio"
                          aria-checked={color === c.id}
                          aria-label={c.label}
                          title={c.label}
                          className="jot-swatch"
                          style={{ background: `var(--sticky-${c.id})` }}
                          onClick={() => setColor(c.id)}
                        />
                      ))}
                    </div>
                    <label className="flex items-center gap-1.5">
                      <span className="sr-only">Who can see this</span>
                      <select className="jot-select" value={privacy} onChange={(e) => setPrivacy(e.target.value)}>
                        {PRIVACY_OPTIONS.map((p) => (
                          <option key={p.id} value={p.id}>{p.label}</option>
                        ))}
                      </select>
                    </label>
                    <span className={`jot-count${over ? " jot-count--over" : ""}`} aria-live="polite">
                      {STICKY_MAX_CHARS - length}
                    </span>
                  </div>

                  {error && <p className="jot-error" role="alert">{error}</p>}

                  <div className="jot-footer">
                    <span className="jot-hint">
                      {privacy === "public" ? "Shows in Feed, Explore and the fediverse" : privacy === "friends_only" ? "Only your pen pals see this" : "Only you see this"}
                    </span>
                    <span className="flex items-center">
                      <button type="button" className="jot-cancel" onClick={close}>Cancel</button>
                      <button type="button" className="jot-post" onClick={submit} disabled={!canPost}>
                        {saving ? "Sticking…" : editing ? "Save" : "Stick it"}
                      </button>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {posted && !open && (
        <div className="jot-toast" role="status">
          {posted.edited ? "Sticky updated." : "Stuck to your journal."}{" "}
          <Link href={posted.href} onClick={() => setPosted(null)}>View</Link>
        </div>
      )}
    </>,
    document.body
  );
}
