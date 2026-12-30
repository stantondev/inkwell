"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useEditor, EditorContent } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import Link from "@tiptap/extension-link";
import CharacterCount from "@tiptap/extension-character-count";
import Underline from "@tiptap/extension-underline";
import Highlight from "@tiptap/extension-highlight";
import { TextStyle } from "@tiptap/extension-text-style";
import Color from "@tiptap/extension-color";
import TextAlign from "@tiptap/extension-text-align";
import Typography from "@tiptap/extension-typography";
import Subscript from "@tiptap/extension-subscript";
import Superscript from "@tiptap/extension-superscript";
import { Table, TableRow, TableCell, TableHeader } from "@tiptap/extension-table";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import type { Editor } from "@tiptap/react";
import { NodeSelection, Selection } from "@tiptap/pm/state";
import NextLink from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { draftsCreatedHere } from "./created-here";
import { ScheduleButton } from "./schedule-button";
import { songFrom, mightBeFediverseMedia, parseMusicUrl, resolveMusicEmbed, type MusicMetadata } from "@/lib/music";
import { ListeningCard } from "@/components/listening-card";
import { resizeEntryImage } from "@/lib/image-utils";
import { imageFilesFrom, uploadImageFile, uploadImageBatch, uploadImageDataUri, addingLabel, pictureInsertPoint } from "@/lib/image-paste";
import { SketchPad, type SketchSaveResult } from "@/components/sketch-pad";

/** Dropping or pasting this many pictures at once makes a photo gallery. */
const GALLERY_FROM = 3;
import { CATEGORIES } from "@/lib/categories";
import { Spacing } from "@/lib/tiptap-spacing";
import { CircleEmbed, type CircleEmbedAttrs } from "@/lib/tiptap-circle-embed";
import { LinkEmbed, type LinkEmbedAttrs } from "@/lib/tiptap-link-embed";
import { PhotoGallery, type PhotoGalleryAttrs } from "@/lib/tiptap-photo-gallery";
import { GalleryEditorPanel } from "@/app/editor/gallery-editor-panel";
import { MentionDropdown } from "@/components/mention-dropdown";
import { FloatingPopup } from "@/components/floating-popup";
import { isMarkdown, isPlainTextHtml, markdownToHtml } from "@/lib/markdown-paste";
import { MoodInput, LocationInput } from "@/app/editor/mood-input";
import { EditorMenus, type SlashState } from "@/lib/tiptap-editor-menus";
import { SlashMenu, filterSlashItems, runSlashItem, type SlashItem } from "@/app/editor/slash-menu";
import { LinkPopover, normalizeLink } from "@/app/editor/link-popover";
import { TagInput } from "@/app/editor/tag-input";
import { Picture } from "@/app/editor/figure-node";
import { BlockHandle, moveBlock } from "@/app/editor/block-handle";
import { cleanPastedHtml } from "@/lib/paste-cleanup";
import { PublishReview, type PublishReviewLine } from "@/app/editor/publish-review";
import { UserpicPicker } from "@/components/userpic-picker";
import { normalizeMoodTheme, type MoodTheme } from "@/lib/moods";
import { readingMinutes } from "@/lib/reading-time";
import { DeleteDialog } from "@/app/editor/delete-dialog";
import { halloweenPrompt } from "@/lib/halloween-prompts";
import { holidayPrompt } from "@/lib/holiday-prompts";
import { FIRST_ENTRY_PROMPTS, firstEntryPrompt } from "@/lib/first-entry-prompts";
import { openPrompt, promptById, weeklyPrompt } from "@/lib/writing-prompts";
import { trackFeature } from "@/lib/usage";
import { PromptCard, PromptInvite } from "@/app/editor/prompt-card";
import { SkyPromptCard } from "@/app/editor/sky-prompt-card";
import { isSkyPrompt } from "@/lib/astro/sky-prompts";

type Privacy = "public" | "friends_only" | "private" | "custom" | "paid" | "circle";

interface FriendFilter {
  id: string;
  name: string;
  member_ids: string[];
}

interface SeriesOption {
  id: string;
  title: string;
  entry_count: number;
}

interface EditorState {
  title: string;
  mood: string;
  moodKey: string | null;
  location: string;
  /** The userpic this entry wears; null is the avatar. */
  userpicId: string | null;
  music: string;
  privacy: Privacy;
  customFilterId: string | null;
  tags: string;
  excerpt: string;
  category: string | null;
  seriesId: string | null;
  sensitive: boolean;
  contentWarning: string;
  /** The writer's description of the cover picture (alt text). */
  coverImageAlt: string;
  /** Entry date as a datetime-local value (local time), or "" for none. */
  publishedAt: string;
  /** The circle this entry is posted in, and the circle prompt it answers. */
  circleId: string | null;
  circlePromptId: string | null;
  /** The writing prompt on the card above the page (lib/writing-prompts.ts), if any. */
  writingPrompt: string | null;
}

interface MyCircle {
  id: string;
  name: string;
  slug: string;
  viewer_role?: string | null;
}

// <input type="datetime-local"> works in the writer's local time, to the minute.
function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function isFutureDate(value: string): boolean {
  return !!value && new Date(value).getTime() > Date.now() + 60_000;
}

// The date is only sent when the writer changed it: the input drops seconds, so
// re-sending an untouched date (like an imported post's original one) would nudge
// it. A future date on a draft means "schedule": a plain draft is only scheduled
// by pressing Schedule, but an already-scheduled one follows date changes as it
// saves, and moving its date to the past (or clearing it) unschedules it.
function datePayload(
  value: string,
  loaded: string,
  isDraft: boolean,
  wasScheduled: boolean,
): { published_at?: string | null; scheduled_at?: string | null } {
  if (value === loaded) return {};
  if (isFutureDate(value)) {
    return isDraft && wasScheduled ? { scheduled_at: new Date(value).toISOString() } : {};
  }
  const date = !value ? (isDraft ? { published_at: null } : {}) : { published_at: new Date(value).toISOString() };
  return wasScheduled ? { ...date, scheduled_at: null } : date;
}

const DEFAULT_DRAFT_LIMIT = 25;

function draftLimitMessage(limit: number): string {
  return `You've filled all ${limit} draft pages on the free plan. Finish or delete a draft to make room, or get unlimited drafts with Plus.`;
}

function apiErrorMessage(err: unknown, fallback: string): string {
  const e = err as { error?: string; errors?: Record<string, string[]>; limit?: number };
  if (e?.error === "draft_limit_reached") return draftLimitMessage(typeof e.limit === "number" ? e.limit : DEFAULT_DRAFT_LIMIT);
  if (e?.error) return e.error;
  const first = e?.errors ? Object.entries(e.errors)[0] : undefined;
  if (first) return `${first[0] === "published_at" ? "Date" : first[0].replace(/_/g, " ")} ${first[1]?.[0] ?? "is invalid"}`;
  return fallback;
}

const PRIVACY_OPTIONS: { value: Privacy; label: string; icon: string }[] = [
  { value: "public",       label: "Public",        icon: "🌍" },
  { value: "friends_only", label: "Pen Pals only",   icon: "👥" },
  { value: "private",      label: "Private",        icon: "🔒" },
  { value: "custom",       label: "Custom filter",  icon: "⚙️" },
];

const TEXT_COLORS = [
  { label: "Default", value: "" },
  { label: "Black", value: "#1c1917" },
  { label: "Gray", value: "#78716c" },
  { label: "Red", value: "#dc2626" },
  { label: "Orange", value: "#ea580c" },
  { label: "Blue", value: "#2563eb" },
  { label: "Green", value: "#16a34a" },
  { label: "Purple", value: "#7c3aed" },
  { label: "Pink", value: "#db2777" },
];

const HIGHLIGHT_COLORS = [
  { label: "Yellow", value: "#fef08a" },
  { label: "Green", value: "#bbf7d0" },
  { label: "Blue", value: "#bfdbfe" },
  { label: "Pink", value: "#fbcfe8" },
  { label: "Purple", value: "#e9d5ff" },
];

// ─── Toolbar components ───────────────────────────────────────────────────────

function Btn({
  onClick, active = false, disabled = false, title, children, className = "", expanded,
}: {
  onClick: () => void; active?: boolean; disabled?: boolean; title: string; children: React.ReactNode; className?: string;
  /** Set for buttons that open a menu. */
  expanded?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={title}
      aria-pressed={expanded === undefined ? active : undefined}
      aria-haspopup={expanded === undefined ? undefined : "menu"}
      aria-expanded={expanded}
      className={`editor-tool-btn w-7 h-7 flex-none flex items-center justify-center rounded transition-colors disabled:opacity-25 ${className}`}
      style={{
        background: active ? "var(--accent-light)" : "transparent",
        color: active ? "var(--accent)" : "var(--muted)",
      }}
    >
      {children}
    </button>
  );
}

function Sep() {
  return <div className="w-px h-5 mx-0.5 self-center" style={{ background: "var(--border)" }} aria-hidden="true" />;
}

// Dropdown wrapper for toolbar menus. The menu is a portal (FloatingPopup):
// the toolbar scrolls sideways on phones, which clipped menus drawn inside it.
function ToolbarDropdown({ label, active, renderContent, title, disabled = false }: {
  label: React.ReactNode; active?: boolean; renderContent: (close: () => void) => React.ReactNode; title: string;
  align?: "left" | "right"; disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);

  return (
    <div className="relative flex-none" ref={ref}>
      <Btn onClick={() => setOpen((v) => !v)} active={active || open} title={title} expanded={open} disabled={disabled}>
        {label}
      </Btn>
      <FloatingPopup anchorRef={ref} open={open} onClose={close} placement="bottom"
        className="editor-toolbar-menu rounded-lg border shadow-lg py-1 min-w-[160px]"
        style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
        {renderContent(close)}
      </FloatingPopup>
    </div>
  );
}

function DropdownItem({ onClick, active, danger = false, children }: {
  onClick: () => void; active?: boolean; danger?: boolean; children: React.ReactNode;
}) {
  return (
    <button type="button" onClick={onClick}
      className="w-full text-left px-3 py-1.5 text-sm flex items-center gap-2 transition-colors"
      style={{
        background: active ? "var(--accent-light)" : "transparent",
        color: danger ? "var(--danger)" : active ? "var(--accent)" : "var(--foreground)",
      }}>
      {children}
    </button>
  );
}

// ─── Main Toolbar ─────────────────────────────────────────────────────────────
// One row: the things writers reach for while writing stay visible; inserts
// they use now and then live under "+", and page options under "⋯". (It was
// 27 buttons in two rows.) Everything here is also in the "/" menu or has a
// Markdown shortcut.

const Icon = {
  link: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>,
  image: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>,
  plus: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
  more: <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>,
  alignLeft: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="15" y2="12"/><line x1="3" y1="18" x2="18" y2="18"/></svg>,
  alignCenter: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="6" y1="12" x2="18" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>,
  alignRight: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="9" y1="12" x2="21" y2="12"/><line x1="6" y1="18" x2="21" y2="18"/></svg>,
  check: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>,
};

function MenuCheck({ on }: { on: boolean }) {
  return <span className="w-3 inline-flex justify-center" style={{ color: "var(--accent)" }}>{on ? Icon.check : null}</span>;
}

function EditorToolbar({ editor, htmlMode, onToggleHtml, onUploadImage, isUploading, focusMode, onToggleFocus, comfortMode, onToggleComfort, wide, onToggleWide, onLink, onInsertCircle, onInsertLinkEmbed, onInsertGallery, onDraw, previewLabel, onPreview, deleteLabel, onDelete }: {
  editor: Editor | null; htmlMode: boolean; onToggleHtml: () => void;
  onUploadImage: (file: File) => void; isUploading: boolean;
  focusMode: boolean; onToggleFocus: () => void;
  comfortMode: boolean; onToggleComfort: () => void;
  wide: boolean; onToggleWide: () => void;
  onLink: () => void;
  onInsertCircle: () => void;
  onInsertLinkEmbed: () => void;
  onInsertGallery: () => void;
  onDraw: () => void;
  /** "Preview as readers see it" (drafts) / "View the published entry"; null hides it. */
  previewLabel: string | null;
  onPreview: () => void;
  /** "Delete draft" / "Delete entry" / "Discard"; null hides it. */
  deleteLabel: string | null;
  onDelete: () => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageAnchorRef = useRef<HTMLDivElement>(null);
  const [showImageMenu, setShowImageMenu] = useState(false);
  const [imageUrlOpen, setImageUrlOpen] = useState(false);
  const [imageUrl, setImageUrl] = useState("");

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onUploadImage(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
    setShowImageMenu(false);
  }, [onUploadImage]);

  const moreMenu = (
    <ToolbarDropdown label={Icon.more} title="Page options" align="right"
      renderContent={(close) => (
        <>
          <DropdownItem onClick={() => { onToggleWide(); close(); }} active={false}>
            <MenuCheck on={wide} /> Wide page
          </DropdownItem>
          <DropdownItem onClick={() => { onToggleComfort(); close(); }} active={false}>
            <MenuCheck on={comfortMode} /> Warm paper (easier on the eyes)
          </DropdownItem>
          <div className="my-1 border-t" style={{ borderColor: "var(--border)" }} />
          <DropdownItem onClick={() => { onToggleHtml(); close(); }} active={false}>
            <MenuCheck on={htmlMode} /> Edit as HTML
          </DropdownItem>
          {previewLabel && (
            <DropdownItem onClick={() => { close(); onPreview(); }} active={false}>
              <MenuCheck on={false} /> {previewLabel} ↗
            </DropdownItem>
          )}
          {deleteLabel && (
            <>
              <div className="my-1 border-t" style={{ borderColor: "var(--border)" }} />
              <DropdownItem onClick={() => { close(); onDelete(); }} active={false} danger>
                <MenuCheck on={false} /> {deleteLabel}…
              </DropdownItem>
            </>
          )}
        </>
      )}
    />
  );

  const focusBtn = (
    <Btn onClick={onToggleFocus} active={focusMode} title={focusMode ? "Leave focus mode (Esc)" : "Focus mode: hide everything but the page"}>
      {focusMode ? (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/>
        </svg>
      ) : (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>
        </svg>
      )}
    </Btn>
  );

  if (!editor) return null;

  if (htmlMode) {
    return (
      <div className="editor-toolbar-wrap flex items-center gap-0.5 px-1 py-1" role="toolbar" aria-label="Editor">
        <button type="button" onClick={onToggleHtml} className="editor-toolbar-textbtn">
          ← Back to the visual editor
        </button>
        <div className="flex-1" />
        {focusBtn}
        {moreMenu}
      </div>
    );
  }

  // Determine current block type label
  const blockLabel = editor.isActive("heading", { level: 1 }) ? "H1"
    : editor.isActive("heading", { level: 2 }) ? "H2"
    : editor.isActive("heading", { level: 3 }) ? "H3"
    : "Aa";

  const align = editor.isActive({ textAlign: "center" }) ? "center" : editor.isActive({ textAlign: "right" }) ? "right" : "left";
  // In a picture's caption: block changes would replace the picture.
  const inPicture = editor.isActive("image");
  const rawSpacing = editor.isActive("bulletList") ? editor.getAttributes("bulletList").spacing
    : editor.isActive("orderedList") ? editor.getAttributes("orderedList").spacing
    : editor.isActive("taskList") ? editor.getAttributes("taskList").spacing
    : editor.getAttributes(editor.isActive("heading") ? "heading" : "paragraph").spacing;
  // null and "normal" both mean one blank line
  const spacing = rawSpacing === "normal" ? null : (rawSpacing ?? null);

  return (
    <div className="editor-toolbar-wrap flex items-center gap-0.5 px-1 py-1" role="toolbar" aria-label="Formatting">
      {/* ── Block type ── */}
      <ToolbarDropdown
        label={<span style={{ fontWeight: 700, fontSize: 11, minWidth: 16, textAlign: "center", fontFamily: "var(--font-lora, Georgia, serif)" }}>{blockLabel}</span>}
        active={editor.isActive("heading")}
        disabled={inPicture}
        title="Text or heading"
        renderContent={(close) => (
          <>
            <DropdownItem onClick={() => { editor.chain().focus().setParagraph().run(); close(); }}
              active={!editor.isActive("heading")}>
              <span className="w-6 text-xs" style={{ color: "var(--muted)" }}>¶</span> Text
            </DropdownItem>
            <DropdownItem onClick={() => { editor.chain().focus().toggleHeading({ level: 1 }).run(); close(); }}
              active={editor.isActive("heading", { level: 1 })}>
              <span className="w-6" style={{ fontWeight: 700, fontSize: 13 }}>H1</span> Big heading
            </DropdownItem>
            <DropdownItem onClick={() => { editor.chain().focus().toggleHeading({ level: 2 }).run(); close(); }}
              active={editor.isActive("heading", { level: 2 })}>
              <span className="w-6" style={{ fontWeight: 700, fontSize: 12 }}>H2</span> Heading
            </DropdownItem>
            <DropdownItem onClick={() => { editor.chain().focus().toggleHeading({ level: 3 }).run(); close(); }}
              active={editor.isActive("heading", { level: 3 })}>
              <span className="w-6" style={{ fontWeight: 600, fontSize: 11 }}>H3</span> Small heading
            </DropdownItem>
          </>
        )}
      />
      <Sep />

      {/* ── Inline formatting ── */}
      <Btn onClick={() => editor.chain().focus().toggleBold().run()}
        active={editor.isActive("bold")} title="Bold (⌘B)">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 4h8a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"/><path d="M6 12h9a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"/>
        </svg>
      </Btn>
      <Btn onClick={() => editor.chain().focus().toggleItalic().run()}
        active={editor.isActive("italic")} title="Italic (⌘I)">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <line x1="19" y1="4" x2="10" y2="4"/><line x1="14" y1="20" x2="5" y2="20"/><line x1="15" y1="4" x2="9" y2="20"/>
        </svg>
      </Btn>
      <Btn onClick={() => editor.chain().focus().toggleUnderline().run()}
        active={editor.isActive("underline")} title="Underline (⌘U)">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 3v7a6 6 0 0 0 6 6 6 6 0 0 0 6-6V3"/><line x1="4" y1="21" x2="20" y2="21"/>
        </svg>
      </Btn>
      <Btn onClick={() => editor.chain().focus().toggleStrike().run()}
        active={editor.isActive("strike")} title="Strikethrough (⌘⇧S)">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="5" y1="12" x2="19" y2="12"/><path d="M16 6a3 3 0 0 0-5.19 2.06C10.03 9.74 10.9 11.06 12 12c1.1.94 2 2.02 2 3.44A3 3 0 0 1 8.5 18"/>
        </svg>
      </Btn>

      {/* ── Highlight, colour, sub/superscript ── */}
      <ToolbarDropdown
        label={
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>
          </svg>
        }
        active={editor.isActive("highlight") || !!editor.getAttributes("textStyle").color || editor.isActive("subscript") || editor.isActive("superscript")}
        title="Highlight and colour"
        renderContent={(close) => (
          <div className="p-2 w-[208px]">
            <div className="text-[10px] uppercase tracking-wider mb-1.5 px-1" style={{ color: "var(--muted)" }}>Highlight</div>
            <div className="flex gap-1 mb-2 px-1">
              <button type="button" onClick={() => { editor.chain().focus().unsetHighlight().run(); close(); }}
                className="w-6 h-6 rounded border flex items-center justify-center text-xs"
                style={{ borderColor: "var(--border)" }} title="No highlight">
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
              {HIGHLIGHT_COLORS.map((c) => (
                <button key={c.value} type="button"
                  onClick={() => { editor.chain().focus().toggleHighlight({ color: c.value }).run(); close(); }}
                  className="w-6 h-6 rounded border"
                  style={{ background: c.value, borderColor: editor.isActive("highlight", { color: c.value }) ? "var(--accent)" : "transparent" }}
                  title={c.label} />
              ))}
            </div>
            <div className="text-[10px] uppercase tracking-wider mb-1.5 px-1" style={{ color: "var(--muted)" }}>Text colour</div>
            <div className="flex flex-wrap gap-1 mb-2 px-1">
              {TEXT_COLORS.map((c) => (
                <button key={c.label} type="button"
                  onClick={() => {
                    if (c.value === "") { editor.chain().focus().unsetColor().run(); }
                    else { editor.chain().focus().setColor(c.value).run(); }
                    close();
                  }}
                  className="w-6 h-6 rounded border flex items-center justify-center"
                  style={{
                    background: c.value || "var(--background)",
                    borderColor: (c.value && editor.getAttributes("textStyle").color === c.value) ? "var(--accent)" : "var(--border)",
                  }}
                  title={c.label}>
                  {c.value === "" && <span className="text-[9px]" style={{ color: "var(--muted)" }}>Aa</span>}
                </button>
              ))}
            </div>
            <div className="border-t pt-1.5 mt-1 flex gap-1" style={{ borderColor: "var(--border)" }}>
              <button type="button" onClick={() => { editor.chain().focus().toggleSuperscript().run(); close(); }}
                className="flex-1 px-2 py-1 rounded text-xs transition-colors"
                style={{
                  background: editor.isActive("superscript") ? "var(--accent-light)" : "transparent",
                  color: editor.isActive("superscript") ? "var(--accent)" : "var(--muted)",
                }}>
                X<sup>2</sup> Superscript
              </button>
              <button type="button" onClick={() => { editor.chain().focus().toggleSubscript().run(); close(); }}
                className="flex-1 px-2 py-1 rounded text-xs transition-colors"
                style={{
                  background: editor.isActive("subscript") ? "var(--accent-light)" : "transparent",
                  color: editor.isActive("subscript") ? "var(--accent)" : "var(--muted)",
                }}>
                X<sub>2</sub> Subscript
              </button>
            </div>
          </div>
        )}
      />
      <Sep />

      {/* ── Lists & quote ── */}
      <Btn onClick={() => editor.chain().focus().toggleBulletList().run()}
        active={editor.isActive("bulletList")} disabled={inPicture} title="Bulleted list (start a line with -)">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="9" y1="6" x2="20" y2="6"/><line x1="9" y1="12" x2="20" y2="12"/><line x1="9" y1="18" x2="20" y2="18"/>
          <circle cx="4" cy="6" r="1.2" fill="currentColor" stroke="none"/>
          <circle cx="4" cy="12" r="1.2" fill="currentColor" stroke="none"/>
          <circle cx="4" cy="18" r="1.2" fill="currentColor" stroke="none"/>
        </svg>
      </Btn>
      <Btn onClick={() => editor.chain().focus().toggleOrderedList().run()}
        active={editor.isActive("orderedList")} disabled={inPicture} title="Numbered list (start a line with 1.)">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="10" y1="6" x2="21" y2="6"/><line x1="10" y1="12" x2="21" y2="12"/><line x1="10" y1="18" x2="21" y2="18"/>
          <path d="M4 6h1v4M4 10h2" fill="none"/><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1" fill="none"/>
        </svg>
      </Btn>
      <Btn onClick={() => editor.chain().focus().toggleTaskList().run()}
        active={editor.isActive("taskList")} disabled={inPicture} title="Checklist (start a line with [ ])">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="5" width="6" height="6" rx="1"/><path d="M5 8l1.5 1.5L9 7"/>
          <line x1="13" y1="8" x2="21" y2="8"/>
          <rect x="3" y="14" width="6" height="6" rx="1"/>
          <line x1="13" y1="17" x2="21" y2="17"/>
        </svg>
      </Btn>
      <Btn onClick={() => editor.chain().focus().toggleBlockquote().run()}
        active={editor.isActive("blockquote")} disabled={inPicture} title="Quote (start a line with >)">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M7 7h4v4c0 3-2 5-4 6"/><path d="M14 7h4v4c0 3-2 5-4 6"/>
        </svg>
      </Btn>
      <Sep />

      {/* ── Link, picture, more to add ── */}
      <Btn onClick={onLink} active={editor.isActive("link")} title="Link (⌘K)">
        {Icon.link}
      </Btn>
      <div className="relative flex-none" ref={imageAnchorRef}>
        <Btn onClick={() => { setShowImageMenu((v) => !v); setImageUrlOpen(false); }} expanded={showImageMenu} disabled={isUploading}
          title={isUploading ? "Uploading…" : "Picture"}>
          {isUploading ? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
              className="animate-spin">
              <circle cx="12" cy="12" r="10" strokeDasharray="32" strokeDashoffset="12" />
            </svg>
          ) : Icon.image}
        </Btn>
        <FloatingPopup anchorRef={imageAnchorRef} open={showImageMenu} onClose={() => setShowImageMenu(false)} placement="bottom"
          className="editor-toolbar-menu rounded-lg border shadow-lg py-1 min-w-[220px]"
          style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
              <button type="button"
                onClick={() => { fileInputRef.current?.click(); }}
                className="w-full text-left px-3 py-2 text-sm hover:bg-[var(--accent-light)] transition-colors flex items-center gap-2"
                style={{ color: "var(--foreground)" }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                  <polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
                </svg>
                Upload from your device
              </button>
              {imageUrlOpen ? (
                <form className="px-2 py-1.5 flex gap-1"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const src = normalizeLink(imageUrl);
                    if (src && /^https?:/i.test(src)) editor.chain().focus().insertPicture({ src }).run();
                    setImageUrl(""); setImageUrlOpen(false); setShowImageMenu(false);
                  }}>
                  <input autoFocus value={imageUrl} onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="https://…" aria-label="Picture address"
                    className="flex-1 min-w-0 rounded border px-2 py-1 text-sm"
                    style={{ borderColor: "var(--border)", background: "var(--background)", color: "var(--foreground)" }} />
                  <button type="submit" className="rounded px-2 text-xs font-medium" style={{ background: "var(--accent)", color: "var(--background)" }}>Add</button>
                </form>
              ) : (
                <button type="button"
                  onClick={() => setImageUrlOpen(true)}
                  className="w-full text-left px-3 py-2 text-sm hover:bg-[var(--accent-light)] transition-colors flex items-center gap-2"
                  style={{ color: "var(--foreground)" }}>
                  {Icon.link}
                  From a web address
                </button>
              )}
              <button type="button"
                onClick={() => { setShowImageMenu(false); onDraw(); }}
                className="w-full text-left px-3 py-2 text-sm hover:bg-[var(--accent-light)] transition-colors flex items-center gap-2"
                style={{ color: "var(--foreground)" }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 20l1.2-4.6L16.5 4.1a1.6 1.6 0 0 1 2.3 0l1.1 1.1a1.6 1.6 0 0 1 0 2.3L8.6 18.8z"/><path d="M14.5 6.1l3.4 3.4"/>
                </svg>
                Draw a picture
              </button>
              <button type="button"
                onClick={() => { setShowImageMenu(false); onInsertGallery(); }}
                className="w-full text-left px-3 py-2 text-sm hover:bg-[var(--accent-light)] transition-colors flex items-center gap-2"
                style={{ color: "var(--foreground)" }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>
                </svg>
                Photo gallery
              </button>
        </FloatingPopup>
        <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/gif,image/webp,image/avif"
          className="hidden" onChange={handleFileSelect} />
      </div>
      <ToolbarDropdown label={Icon.plus} title="Add a divider, table, link preview… (or type / on a new line)"
        renderContent={(close) => (
          <>
            <DropdownItem onClick={() => { editor.chain().focus().setHorizontalRule().run(); close(); }}>
              <span className="w-5 text-center" style={{ color: "var(--muted)" }}>—</span> Divider
            </DropdownItem>
            <DropdownItem onClick={() => { close(); onInsertLinkEmbed(); }}>
              <span className="w-5 text-center" style={{ color: "var(--muted)" }}>▭</span> Link preview
            </DropdownItem>
            <DropdownItem onClick={() => { editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(); close(); }}>
              <span className="w-5 text-center" style={{ color: "var(--muted)" }}>▦</span> Table
            </DropdownItem>
            <DropdownItem onClick={() => { editor.chain().focus().toggleCodeBlock().run(); close(); }} active={editor.isActive("codeBlock")}>
              <span className="w-5 text-center text-xs" style={{ color: "var(--muted)" }}>&lt;/&gt;</span> Code
            </DropdownItem>
            <DropdownItem onClick={() => { close(); onInsertCircle(); }}>
              <span className="w-5 text-center" style={{ color: "var(--muted)" }}>◎</span> Circle card
            </DropdownItem>
          </>
        )}
      />
      <Sep />

      {/* ── Alignment and spacing ── */}
      <ToolbarDropdown
        label={align === "center" ? Icon.alignCenter : align === "right" ? Icon.alignRight : Icon.alignLeft}
        active={align !== "left"}
        title="Alignment"
        renderContent={(close) => (
          <>
            <DropdownItem onClick={() => { editor.chain().focus().setTextAlign("left").run(); close(); }} active={align === "left"}>
              {Icon.alignLeft} Left
            </DropdownItem>
            <DropdownItem onClick={() => { editor.chain().focus().setTextAlign("center").run(); close(); }} active={align === "center"}>
              {Icon.alignCenter} Centre
            </DropdownItem>
            <DropdownItem onClick={() => { editor.chain().focus().setTextAlign("right").run(); close(); }} active={align === "right"}>
              {Icon.alignRight} Right
            </DropdownItem>
          </>
        )}
      />
      <ToolbarDropdown
        label={
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/>
            <path d="M3.5 8 5 6.5 6.5 8M3.5 16 5 17.5 6.5 16M5 6.5v11" strokeWidth="1.5"/>
          </svg>
        }
        active={spacing != null && spacing !== "tight"}
        title="Space between lines of this paragraph and the next"
        renderContent={(close) => (
          <>
            <DropdownItem onClick={() => { editor.chain().focus().setSpacing("tight").run(); close(); }} active={spacing === "tight"}>
              Next line <span className="text-xs ml-auto" style={{ color: "var(--muted)" }}>tight</span>
            </DropdownItem>
            <DropdownItem onClick={() => { editor.chain().focus().setSpacing("normal").run(); close(); }} active={spacing == null}>
              Skip a line <span className="text-xs ml-auto" style={{ color: "var(--muted)" }}>normal</span>
            </DropdownItem>
            <DropdownItem onClick={() => { editor.chain().focus().setSpacing("loose").run(); close(); }} active={spacing === "loose"}>
              Skip two lines <span className="text-xs ml-auto" style={{ color: "var(--muted)" }}>loose</span>
            </DropdownItem>
          </>
        )}
      />
      <Sep />

      {/* ── Undo / Redo ── */}
      <Btn onClick={() => editor.chain().focus().undo().run()}
        disabled={!editor.can().undo()} title="Undo (⌘Z)">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>
        </svg>
      </Btn>
      <Btn onClick={() => editor.chain().focus().redo().run()}
        disabled={!editor.can().redo()} title="Redo (⌘⇧Z)">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13"/>
        </svg>
      </Btn>
      <div className="flex-1" />
      {focusBtn}
      {moreMenu}
    </div>
  );
}

// ─── Bubble Menu (appears on text selection, positioned well below native popup) ──

function EditorBubbleMenu({ editor, isTouchDevice, onShow, onHide, onShouldShowLog, onLink }: { editor: Editor; isTouchDevice: boolean; onShow: () => void; onHide: () => void; onShouldShowLog?: (msg: string) => void; onLink: () => void }) {
  const [showColors, setShowColors] = useState(false);
  const [showHighlights, setShowHighlights] = useState(false);

  // On touch devices: once shown with a valid selection, keep visible until
  // the editor blurs. iOS clears selections as a side effect of native popup
  // rendering — we should ignore that, not hide the BubbleMenu.
  const wasShownWithSelection = useRef(false);

  // Reset on blur — the user has moved away from the editor
  useEffect(() => {
    if (!isTouchDevice) return;
    const onBlur = () => {
      wasShownWithSelection.current = false;
      onShouldShowLog?.("blur → reset lock");
    };
    editor.on("blur", onBlur);
    return () => { editor.off("blur", onBlur); };
  }, [editor, isTouchDevice, onShouldShowLog]);

  const shouldShow = useCallback(({ state }: { state: { selection: { from: number; to: number } } }) => {
    const { from, to } = state.selection;
    // A whole block selected (a picture, or a block picked up by its handle)
    // isn't text to format; pictures have their own controls.
    if (state.selection instanceof NodeSelection) return false;
    const hasSelection = from !== to;
    if (hasSelection) {
      wasShownWithSelection.current = true;
      onShouldShowLog?.(`sel ${from}-${to} → YES`);
      return true;
    }
    // On touch: once shown, stay visible until blur (ignore iOS deselect side effects)
    if (isTouchDevice && wasShownWithSelection.current) {
      onShouldShowLog?.(`empty, locked → YES`);
      return true;
    }
    onShouldShowLog?.(`empty → NO`);
    return false;
  }, [isTouchDevice, onShouldShowLog]);

  return (
    <BubbleMenu
      editor={editor}
      style={{ zIndex: 50 }}
      updateDelay={isTouchDevice ? 500 : 150}
      shouldShow={shouldShow}
      options={isTouchDevice ? {
        // Below the selection, well clear of the phone's own copy/paste menu
        placement: "bottom-start",
        offset: 80,
        flip: true,
        onShow,
        onHide,
      } : {
        // Just above the selection, where every desktop editor puts it
        placement: "top",
        offset: 8,
        flip: true,
        onShow,
        onHide,
      }}>
      <div className="editor-bubble-menu">
        <Btn onClick={() => editor.chain().focus().toggleBold().run()}
          active={editor.isActive("bold")} title="Bold">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 4h8a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"/><path d="M6 12h9a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"/>
          </svg>
        </Btn>
        <Btn onClick={() => editor.chain().focus().toggleItalic().run()}
          active={editor.isActive("italic")} title="Italic">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="19" y1="4" x2="10" y2="4"/><line x1="14" y1="20" x2="5" y2="20"/><line x1="15" y1="4" x2="9" y2="20"/>
          </svg>
        </Btn>
        <Btn onClick={() => editor.chain().focus().toggleUnderline().run()}
          active={editor.isActive("underline")} title="Underline">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 3v7a6 6 0 0 0 6 6 6 6 0 0 0 6-6V3"/><line x1="4" y1="21" x2="20" y2="21"/>
          </svg>
        </Btn>
        <Btn onClick={() => editor.chain().focus().toggleStrike().run()}
          active={editor.isActive("strike")} title="Strikethrough">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="5" y1="12" x2="19" y2="12"/><path d="M16 6a3 3 0 0 0-5.19 2.06C10.03 9.74 10.9 11.06 12 12c1.1.94 2 2.02 2 3.44A3 3 0 0 1 8.5 18"/>
          </svg>
        </Btn>
        <Sep />
        {/* Highlight with color sub-menu */}
        <div className="relative">
          <Btn onClick={() => { setShowHighlights((v) => !v); setShowColors(false); }}
            active={editor.isActive("highlight")} title="Highlight">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>
            </svg>
          </Btn>
          {showHighlights && (
            <div className="absolute top-full left-1/2 -translate-x-1/2 mt-1 z-[55] rounded-lg border shadow-lg p-2 flex gap-1"
              style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
              <button type="button" onClick={() => { editor.chain().focus().unsetHighlight().run(); setShowHighlights(false); }}
                className="w-6 h-6 rounded border flex items-center justify-center"
                style={{ borderColor: "var(--border)" }} title="Remove">
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
              {HIGHLIGHT_COLORS.map((c) => (
                <button key={c.value} type="button"
                  onClick={() => { editor.chain().focus().toggleHighlight({ color: c.value }).run(); setShowHighlights(false); }}
                  className="w-6 h-6 rounded border"
                  style={{ background: c.value, borderColor: editor.isActive("highlight", { color: c.value }) ? "var(--accent)" : "transparent" }}
                  title={c.label} />
              ))}
            </div>
          )}
        </div>
        {/* Text color */}
        <div className="relative">
          <Btn onClick={() => { setShowColors((v) => !v); setShowHighlights(false); }}
            active={!!editor.getAttributes("textStyle").color} title="Text color">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 20h16"/><path d="m6 16 6-12 6 12"/><path d="M8 12h8"/>
            </svg>
          </Btn>
          {showColors && (
            <div className="absolute top-full left-1/2 -translate-x-1/2 mt-1 z-[55] rounded-lg border shadow-lg p-2 flex flex-wrap gap-1 w-[180px]"
              style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
              {TEXT_COLORS.map((c) => (
                <button key={c.label} type="button"
                  onClick={() => {
                    if (c.value === "") { editor.chain().focus().unsetColor().run(); }
                    else { editor.chain().focus().setColor(c.value).run(); }
                    setShowColors(false);
                  }}
                  className="w-6 h-6 rounded border flex items-center justify-center"
                  style={{
                    background: c.value || "var(--background)",
                    borderColor: (c.value && editor.getAttributes("textStyle").color === c.value) ? "var(--accent)" : "var(--border)",
                  }}
                  title={c.label}>
                  {c.value === "" && <span className="text-[9px]" style={{ color: "var(--muted)" }}>Aa</span>}
                </button>
              ))}
            </div>
          )}
        </div>
        <Sep />
        <Btn onClick={onLink} active={editor.isActive("link")} title="Link (⌘K)">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
          </svg>
        </Btn>
        {editor.isActive("link") && (
          <Btn onClick={() => { editor.chain().focus().extendMarkRange("link").unsetLink().run(); }} title="Remove link">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18.84 12.25l1.72-1.71a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
              <path d="M5.16 11.75l-1.72 1.71a5 5 0 0 0 7.07 7.07l1.72-1.71"/>
              <line x1="2" y1="2" x2="22" y2="22"/>
            </svg>
          </Btn>
        )}
      </div>
    </BubbleMenu>
  );
}

// FloatingMenu removed — toolbar provides all the same block insertion options

// ─── Editor Debug Overlay (activate via ?debug=1 URL param) ─────────────────

function EditorDebugOverlay({ editor, isTouchDevice, bubbleVisible, shouldShowLogs = [] }: { editor: Editor; isTouchDevice: boolean; bubbleVisible: boolean; shouldShowLogs?: string[] }) {
  const [events, setEvents] = useState<string[]>([]);
  const [selInfo, setSelInfo] = useState({ from: 0, to: 0 });
  const [viewport, setViewport] = useState({ w: 0, h: 0 });
  const eventsRef = useRef<string[]>([]);

  const addEvent = useCallback((name: string) => {
    const ts = new Date().toLocaleTimeString("en-US", { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" });
    const entry = `${ts} ${name}`;
    eventsRef.current = [entry, ...eventsRef.current.slice(0, 9)];
    setEvents([...eventsRef.current]);
  }, []);

  useEffect(() => {
    setViewport({ w: window.innerWidth, h: window.innerHeight });
    const onResize = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    const onSelUpdate = () => {
      const { from, to } = editor.state.selection;
      setSelInfo({ from, to });
      addEvent(`selectionUpdate ${from}-${to}`);
    };
    const onFocus = () => addEvent("focus");
    const onBlur = () => addEvent("blur");
    const onTransaction = () => addEvent("transaction");

    editor.on("selectionUpdate", onSelUpdate);
    editor.on("focus", onFocus);
    editor.on("blur", onBlur);
    editor.on("transaction", onTransaction);
    return () => {
      editor.off("selectionUpdate", onSelUpdate);
      editor.off("focus", onFocus);
      editor.off("blur", onBlur);
      editor.off("transaction", onTransaction);
    };
  }, [editor, addEvent]);

  const overlayStyle: React.CSSProperties = {
    position: "fixed",
    bottom: 60,
    right: 8,
    width: 280,
    fontSize: 11,
    fontFamily: "monospace",
    background: "rgba(0,0,0,0.85)",
    color: "#0f0",
    padding: 8,
    borderRadius: 6,
    zIndex: 99999,
    maxHeight: 300,
    overflowY: "auto",
    pointerEvents: "none",
    lineHeight: 1.5,
  };

  const hasSelection = selInfo.from !== selInfo.to;

  return (
    <div style={overlayStyle}>
      <div style={{ fontWeight: "bold", marginBottom: 4, color: "#0f0" }}>Editor Debug</div>
      <div>selection: {selInfo.from}–{selInfo.to}</div>
      <div>hasSelection: <span style={{ color: hasSelection ? "#0f0" : "#f55" }}>{hasSelection ? "yes" : "no"}</span></div>
      <div>bubbleVisible: <span style={{ color: bubbleVisible ? "#0f0" : "#f55" }}>{bubbleVisible ? "yes" : "no"}</span></div>
      <div>touchDevice: <span style={{ color: isTouchDevice ? "#ff0" : "#0f0" }}>{isTouchDevice ? "yes" : "no"}</span></div>
      <div>updateDelay: {isTouchDevice ? 500 : 250}ms | grace: {isTouchDevice ? 2000 : 0}ms</div>
      <div>focused: <span style={{ color: editor.isFocused ? "#0f0" : "#f55" }}>{editor.isFocused ? "yes" : "no"}</span></div>
      <div>viewport: {viewport.w}×{viewport.h}</div>
      {shouldShowLogs.length > 0 && (
        <>
          <div style={{ marginTop: 6, borderTop: "1px solid #555", paddingTop: 4, color: "#ff0" }}>
            shouldShow (last 8):
          </div>
          {shouldShowLogs.map((e, i) => (
            <div key={`s${i}`} style={{ color: e.includes("YES") ? "#0f0" : "#f55", fontSize: 10 }}>{e}</div>
          ))}
        </>
      )}
      <div style={{ marginTop: 6, borderTop: "1px solid #333", paddingTop: 4, color: "#8f8" }}>
        Events (last 10):
      </div>
      {events.map((e, i) => (
        <div key={i} style={{ color: i === 0 ? "#0f0" : "#686", fontSize: 10 }}>{e}</div>
      ))}
    </div>
  );
}

// ─── Music input with Spotify / YouTube / Apple Music detection ──────────────

function SpotifyIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" style={{ color: "#1DB954" }}>
      <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/>
    </svg>
  );
}

function YouTubeIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" style={{ color: "#FF0000" }}>
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
    </svg>
  );
}

function AppleMusicIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" style={{ color: "#FA243C" }}>
      <path d="M23.994 6.124a9.23 9.23 0 0 0-.24-2.19c-.317-1.31-1.062-2.31-2.18-3.043A5.022 5.022 0 0 0 19.2.04a9.224 9.224 0 0 0-1.755-.045C17.178 0 16.91 0 16.643 0h-9.48c-.11 0-.22.005-.33.01a9.413 9.413 0 0 0-1.988.17A5.149 5.149 0 0 0 2.72 1.475c-.657.66-1.07 1.438-1.321 2.33a8.46 8.46 0 0 0-.26 1.83l-.005.29v12.15l.005.305c.024.65.098 1.29.26 1.92.254.88.667 1.66 1.32 2.32a5.065 5.065 0 0 0 2.45 1.4c.58.14 1.17.21 1.77.24.18.01.36.01.54.02h9.29c.2 0 .4 0 .59-.01.7-.03 1.39-.1 2.05-.33a4.882 4.882 0 0 0 2.06-1.31 5.06 5.06 0 0 0 1.06-1.78c.21-.57.34-1.17.39-1.78.02-.2.03-.41.03-.61V7.36c0-.12 0-.24-.01-.36l-.02-.87zM17.42 17.45c-.18.56-.52.98-1.01 1.29-.37.23-.79.35-1.23.37-.31.01-.62-.02-.92-.1a13.68 13.68 0 0 1-2.43-.91c-.56-.27-1.09-.58-1.58-.97a5.267 5.267 0 0 1-1.3-1.55c-.3-.55-.47-1.15-.5-1.78a3.168 3.168 0 0 1 .32-1.59c.23-.45.56-.82.96-1.11.37-.27.78-.46 1.24-.53.28-.04.57-.04.86-.01.38.05.74.16 1.09.31.18.08.36.17.53.27V6.46c0-.08.01-.16.03-.24.04-.16.14-.24.3-.22.13.02.26.05.39.09.23.07.45.16.66.27.05.03.1.06.14.1.07.06.1.14.1.24V14.56c0 .31-.02.63-.07.94-.07.46-.21.9-.43 1.3-.2.35-.44.66-.74.93-.2.18-.42.33-.66.46-.12.06-.24.12-.37.17-.08.03-.16.06-.24.09z"/>
    </svg>
  );
}

function MusicNoteIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" className="flex-shrink-0"
      style={{ color: "var(--muted)" }} aria-hidden="true">
      <path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>
    </svg>
  );
}

function MusicInput({ value, onChange, fediverse, checking, onNowPlaying, nowPlayingBusy }: {
  value: string;
  onChange: (v: string) => void;
  /** A PeerTube / Funkwhale / Castopod / Owncast player was found for the link. */
  fediverse?: boolean;
  checking?: boolean;
  /** The writer added a ListenBrainz username: fill the field from it. */
  onNowPlaying?: () => void;
  nowPlayingBusy?: boolean;
}) {
  const embed = parseMusicUrl(value);

  return (
    <div className="flex-1 min-w-[14rem]">
      <div className="flex items-center gap-1.5">
        {embed ? (
          embed.service === "spotify" ? <SpotifyIcon size={14} /> :
          embed.service === "youtube" ? <YouTubeIcon size={14} /> :
          <AppleMusicIcon size={14} />
        ) : fediverse ? (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
            strokeLinecap="round" strokeLinejoin="round" style={{ color: "var(--accent)" }} aria-hidden="true">
            <circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
          </svg>
        ) : (
          <MusicNoteIcon />
        )}
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="listening to… a song, or paste a link"
          className="bg-transparent focus:outline-none text-sm min-w-0 flex-1"
          style={{ color: "var(--foreground)" }}
        />
        {checking && (
          <span className="text-xs flex-shrink-0" style={{ color: "var(--muted)" }}>Looking it up…</span>
        )}
        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="text-xs opacity-40 hover:opacity-80 transition flex-shrink-0"
            aria-label="Clear music"
          >×</button>
        )}
        {onNowPlaying && (
          <button
            type="button"
            onClick={onNowPlaying}
            disabled={nowPlayingBusy}
            className="editor-now-playing"
            title="Fill this in from what you're playing on ListenBrainz"
            aria-label="Now playing: fill this in from ListenBrainz"
          >
            {nowPlayingBusy ? "Checking…" : "♪ Now playing"}
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Save status ──────────────────────────────────────────────────────────────

type SaveStatusType = "idle" | "saving" | "saved" | "error" | "draft_limit";

function SaveStatus({ status, lastSavedAt, unsavedEdits = false, draftsLink = false }: {
  status: SaveStatusType; lastSavedAt: Date | null; unsavedEdits?: boolean;
  /** A saved draft: offer a way to the other drafts beside "Saved". */
  draftsLink?: boolean;
}) {
  return (
    <>
      <span role="status" aria-live="polite" className="editor-save-status">
        <SaveStatusText status={status} lastSavedAt={lastSavedAt} unsavedEdits={unsavedEdits} />
      </span>
      {draftsLink && status === "saved" && lastSavedAt && !unsavedEdits && (
        <NextLink href="/drafts" className="text-xs hidden sm:inline whitespace-nowrap" style={{ color: "var(--muted)", textDecoration: "underline" }}>
          All drafts
        </NextLink>
      )}
    </>
  );
}

function SaveStatusText({ status, lastSavedAt, unsavedEdits }: { status: SaveStatusType; lastSavedAt: Date | null; unsavedEdits: boolean }) {
  if (unsavedEdits && status !== "saving" && status !== "error") {
    return <span className="text-xs" style={{ color: "var(--muted)" }} title="Press ⌘S or Save changes. Readers still see the last saved version.">Unsaved changes</span>;
  }
  if (status === "idle") return null;
  if (status === "saved" && lastSavedAt) {
    const time = lastSavedAt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    return <span className="text-xs" style={{ color: "var(--success)" }}>Saved · {time}</span>;
  }
  if (status === "draft_limit") {
    return <span className="text-xs" style={{ color: "var(--warning, #b45309)" }}>Autosave paused — drafts full</span>;
  }
  const map: Record<Exclude<SaveStatusType, "idle" | "saved" | "draft_limit">, { text: string; color: string }> = {
    saving: { text: "Saving…", color: "var(--muted)" },
    error:  { text: "Save failed", color: "var(--danger)" },
  };
  const s = map[status as keyof typeof map];
  if (!s) return null;
  return <span className="text-xs" style={{ color: s.color }}>{s.text}</span>;
}

function DraftLimitCard({ limit }: { limit: number }) {
  return (
    <div
      className="rounded-xl border p-4 mx-4 mb-4"
      style={{
        borderColor: "var(--warning, #b45309)",
        background: "rgba(180, 83, 9, 0.06)",
      }}
    >
      <p
        className="text-sm font-medium mb-1"
        style={{ fontFamily: "var(--font-lora, Georgia, serif)", fontStyle: "italic" }}
      >
        Your journal is brimming.
      </p>
      <p className="text-xs mb-3" style={{ color: "var(--muted)" }}>
        You&apos;ve filled all {limit} draft pages. Scheduled posts and imported drafts don&apos;t count.
        Finish or delete a draft to make room, or get unlimited drafts with Plus. What you&apos;ve written
        here is kept in this browser until then.
      </p>
      <div className="flex items-center gap-3">
        <NextLink
          href="/drafts"
          className="text-xs font-medium"
          style={{ color: "var(--accent)" }}
        >
          Finish or delete one
        </NextLink>
        <NextLink
          href="/settings/billing"
          className="inline-block rounded-full px-3 py-1 text-xs font-medium transition-opacity hover:opacity-80"
          style={{ background: "var(--accent)", color: "#fff" }}
        >
          Unlock unlimited drafts
        </NextLink>
      </div>
    </div>
  );
}

function StorageLimitCard({ isPlus }: { isPlus: boolean }) {
  return (
    <div
      className="rounded-xl border p-4 mx-4 mb-4"
      style={{
        borderColor: "var(--warning, #b45309)",
        background: "rgba(180, 83, 9, 0.06)",
      }}
    >
      <p
        className="text-sm font-medium mb-1"
        style={{ fontFamily: "var(--font-lora, Georgia, serif)", fontStyle: "italic" }}
      >
        Your image library is full.
      </p>
      <p className="text-xs mb-3" style={{ color: "var(--muted)" }}>
        {isPlus
          ? "You've used all of your image storage. Plus storage grows by 1 GB every year you're a member. Remove unused images from older entries, or get in touch and we'll help."
          : "You've used all 100 MB of image storage. Remove unused images from older entries, or upgrade to Plus for 1 GB that grows every year."}
      </p>
      <a
        href={isPlus ? "/settings/billing#storage" : "/settings/billing"}
        className="inline-block rounded-full px-3 py-1 text-xs font-medium transition-opacity hover:opacity-80"
        style={{ background: "var(--accent)", color: "#fff" }}
      >
        {isPlus ? "See your storage" : "Unlock 1 GB storage"}
      </a>
    </div>
  );
}

// ─── Recovery banner ─────────────────────────────────────────────────────────

// One backup per entry ("…:new" for a page that hasn't been saved yet). It was
// a single key for everything, so opening one entry could offer another
// entry's text, and an old backup could bring back words already replaced.
const LEGACY_RECOVERY_KEY = "inkwell-editor-recovery";
const RECOVERY_KEY_PREFIX = "inkwell-editor-recovery:";
const RECOVERY_MAX_AGE = 7 * 24 * 60 * 60 * 1000; // 7 days

function recoveryKey(entryId: string | null): string {
  return `${RECOVERY_KEY_PREFIX}${entryId ?? "new"}`;
}

function removeRecovery(entryId: string | null) {
  try { localStorage.removeItem(recoveryKey(entryId)); } catch { /* unavailable */ }
}

function htmlHasWords(html: string | null | undefined): boolean {
  if (!html) return false;
  if (/<(img|iframe|video|audio)\b/i.test(html) || /data-(photo-gallery|circle-embed|link-embed)/i.test(html)) return true;
  return !!html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").trim();
}

// Phoenix sometimes sends timestamps without a zone; they're UTC.
function parseServerTime(value: unknown): number | null {
  if (typeof value !== "string" || !value) return null;
  const t = Date.parse(/(?:[zZ]|[+-]\d\d:?\d\d)$/.test(value) ? value : `${value}Z`);
  return isNaN(t) ? null : t;
}

/** The backup for this entry (or for "a new page"), if there's one worth offering. */
function readRecovery(entryId: string | null): RecoveryData | null {
  try {
    // The old single key: move it to its own entry's key, once.
    const legacy = localStorage.getItem(LEGACY_RECOVERY_KEY);
    if (legacy) {
      localStorage.removeItem(LEGACY_RECOVERY_KEY);
      try {
        const old = JSON.parse(legacy) as RecoveryData;
        const key = recoveryKey(old?.entryId ?? null);
        if (old && typeof old.timestamp === "number" && !localStorage.getItem(key)) {
          localStorage.setItem(key, legacy);
        }
      } catch { /* corrupt: dropped */ }
    }
    const raw = localStorage.getItem(recoveryKey(entryId));
    if (!raw) return null;
    const data = JSON.parse(raw) as RecoveryData;
    const stale = !data || typeof data.timestamp !== "number" || Date.now() - data.timestamp > RECOVERY_MAX_AGE;
    const otherEntry = (data?.entryId ?? null) !== entryId;
    const empty = !data?.title?.trim() && !htmlHasWords(data?.htmlMode ? data.htmlSource : data?.bodyHtml);
    if (stale || otherEntry || empty) {
      removeRecovery(entryId);
      return null;
    }
    return data;
  } catch {
    removeRecovery(entryId);
    return null;
  }
}

interface RecoveryData {
  entryId: string | null;
  title: string;
  bodyHtml: string;
  bodyRaw: object | null;
  mood: string;
  moodKey?: string | null;
  location?: string;
  userpicId?: string | null;
  music: string;
  privacy: string;
  customFilterId: string | null;
  tags: string;
  excerpt: string;
  category: string | null;
  seriesId: string | null;
  sensitive: boolean;
  contentWarning: string;
  coverImageId: string | null;
  coverImageAlt?: string;
  writingPrompt?: string | null;
  htmlMode: boolean;
  htmlSource: string;
  timestamp: number;
}

function RecoveryBanner({ onRestore, onDiscard }: { onRestore: () => void; onDiscard: () => void }) {
  const [visible, setVisible] = useState(true);
  if (!visible) return null;
  return (
    <div className="mx-auto mb-4 px-4 py-3 rounded-lg border text-sm flex items-center gap-3 flex-wrap"
      style={{ background: "var(--accent-light)", borderColor: "var(--accent)", color: "var(--foreground)", maxWidth: 720 }}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
      </svg>
      <span style={{ flex: 1 }}>Recovered unsaved work.</span>
      <button type="button" onClick={onRestore}
        className="text-xs font-medium px-3 py-1 rounded-full"
        style={{ background: "var(--accent)", color: "white" }}>
        Restore
      </button>
      <button type="button" onClick={() => { onDiscard(); setVisible(false); }}
        className="text-xs px-3 py-1 rounded-full"
        style={{ border: "1px solid var(--border)", color: "var(--muted)" }}>
        Discard
      </button>
    </div>
  );
}

// ─── Circle Picker Modal ──────────────────────────────────────────────────────

interface CircleData {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  category: string;
  member_count: number;
}

const CIRCLE_CATEGORY_LABELS: Record<string, string> = {
  writing_craft: "Writing & Craft",
  reading_books: "Reading & Books",
  creative_arts: "Creative Arts",
  lifestyle_interests: "Lifestyle",
  tech_learning: "Tech & Learning",
  community: "Community",
};

function LinkEmbedModal({ onSelect, onClose }: {
  onSelect: (attrs: LinkEmbedAttrs) => void;
  onClose: () => void;
}) {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<LinkEmbedAttrs | null>(null);

  const fetchEmbed = async () => {
    const trimmed = url.trim();
    if (!trimmed) return;
    setLoading(true);
    setError("");
    setPreview(null);
    try {
      const res = await fetch("/api/embeds/fetch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: trimmed }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to fetch link metadata");
        return;
      }
      const d = json.data;
      setPreview({
        url: d.url || trimmed,
        title: d.title || null,
        description: d.description || null,
        thumbnailUrl: d.thumbnail_url || null,
        authorName: d.author_name || null,
        providerName: d.provider_name || null,
        siteName: d.site_name || null,
        publishedAt: d.published_at || null,
        embedType: d.embed_type || "link",
      });
    } catch {
      setError("Network error — could not fetch link");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (preview) {
        onSelect(preview);
      } else {
        fetchEmbed();
      }
    }
  };

  const getDomain = (u: string) => {
    try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; }
  };

  return (
    <div className="circle-picker-overlay" onClick={onClose}>
      <div className="circle-picker" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 520 }}>
        <div className="circle-picker-header">
          <h3 style={{ fontFamily: "var(--font-lora, Georgia, serif)", fontWeight: 600, fontSize: 16 }}>Embed a Link</h3>
          <button type="button" onClick={onClose} className="circle-picker-close" aria-label="Close">×</button>
        </div>

        <div style={{ padding: "0 16px" }}>
          <div style={{ display: "flex", gap: 8 }}>
            <input
              type="url"
              value={url}
              onChange={(e) => { setUrl(e.target.value); setPreview(null); setError(""); }}
              onKeyDown={handleKeyDown}
              placeholder="https://example.com/article"
              className="circle-picker-search"
              style={{ flex: 1, margin: 0 }}
              autoFocus
            />
            <button
              type="button"
              onClick={fetchEmbed}
              disabled={loading || !url.trim()}
              style={{
                padding: "6px 16px",
                borderRadius: 8,
                background: "var(--accent)",
                color: "white",
                fontSize: 13,
                fontWeight: 500,
                border: "none",
                cursor: loading || !url.trim() ? "not-allowed" : "pointer",
                opacity: loading || !url.trim() ? 0.5 : 1,
                whiteSpace: "nowrap",
              }}
            >
              {loading ? "Fetching…" : "Fetch"}
            </button>
          </div>

          {error && (
            <p style={{ color: "var(--danger, #c53030)", fontSize: 13, margin: "8px 0 0" }}>{error}</p>
          )}

          {/* Preview card */}
          {preview && (
            <div style={{
              marginTop: 12,
              border: "1px solid var(--border)",
              borderRadius: 10,
              overflow: "hidden",
              background: "var(--surface)",
            }}>
              <div style={{ display: "flex", flexDirection: preview.thumbnailUrl ? "row" : "column" }}>
                {preview.thumbnailUrl && (
                  <div style={{
                    width: 120,
                    minHeight: 100,
                    backgroundImage: `url(${preview.thumbnailUrl})`,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                    flexShrink: 0,
                  }} />
                )}
                <div style={{ padding: "10px 14px", flex: 1, minWidth: 0 }}>
                  {(preview.providerName || preview.siteName) && (
                    <div style={{
                      fontSize: 11,
                      fontVariant: "small-caps",
                      letterSpacing: "0.08em",
                      color: "var(--muted)",
                      fontFamily: "var(--font-lora, Georgia, serif)",
                      marginBottom: 2,
                    }}>
                      {preview.providerName || preview.siteName}
                    </div>
                  )}
                  {preview.title && (
                    <div style={{
                      fontFamily: "var(--font-lora, Georgia, serif)",
                      fontWeight: 700,
                      fontSize: 15,
                      lineHeight: 1.3,
                      color: "var(--foreground)",
                      marginBottom: 4,
                      display: "-webkit-box",
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: "vertical",
                      overflow: "hidden",
                    }}>
                      {preview.title}
                    </div>
                  )}
                  {preview.description && (
                    <div style={{
                      fontSize: 13,
                      color: "var(--muted)",
                      lineHeight: 1.4,
                      display: "-webkit-box",
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: "vertical",
                      overflow: "hidden",
                    }}>
                      {preview.description}
                    </div>
                  )}
                  <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 6 }}>
                    {getDomain(preview.url)}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", padding: "12px 16px 16px" }}>
          <button type="button" onClick={onClose} className="circle-picker-cancel" style={{ margin: 0 }}>Cancel</button>
          {preview && (
            <button
              type="button"
              onClick={() => onSelect(preview)}
              style={{
                padding: "8px 20px",
                borderRadius: 8,
                background: "var(--accent)",
                color: "white",
                fontSize: 14,
                fontWeight: 600,
                border: "none",
                cursor: "pointer",
                fontFamily: "var(--font-lora, Georgia, serif)",
              }}
            >
              Insert
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function CirclePickerModal({ onSelect, onClose }: {
  onSelect: (attrs: CircleEmbedAttrs) => void;
  onClose: () => void;
}) {
  const [circles, setCircles] = useState<CircleData[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch("/api/my-circles")
      .then((r) => r.json())
      .then((res) => {
        setCircles(res.data || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = circles.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="circle-picker-overlay" onClick={onClose}>
      <div className="circle-picker" onClick={(e) => e.stopPropagation()}>
        <div className="circle-picker-header">
          <h3 style={{ fontFamily: "var(--font-lora, Georgia, serif)", fontWeight: 600, fontSize: 16 }}>Embed a Circle</h3>
          <button type="button" onClick={onClose} className="circle-picker-close" aria-label="Close">×</button>
        </div>
        {circles.length > 3 && (
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search your circles…"
            className="circle-picker-search"
            autoFocus
          />
        )}
        <div className="circle-picker-list">
          {loading ? (
            <div className="circle-picker-empty">Loading…</div>
          ) : filtered.length === 0 ? (
            <div className="circle-picker-empty">
              {circles.length === 0
                ? "You haven't joined any circles yet."
                : "No circles match your search."}
            </div>
          ) : (
            filtered.map((c) => (
              <button
                key={c.id}
                type="button"
                className="circle-picker-item"
                onClick={() => onSelect({
                  slug: c.slug,
                  name: c.name,
                  description: c.description,
                  category: c.category,
                  memberCount: c.member_count,
                })}
              >
                <span className="circle-picker-item-name">{c.name}</span>
                <span className="circle-picker-item-meta">
                  <span className="circle-picker-item-category">{CIRCLE_CATEGORY_LABELS[c.category] || c.category}</span>
                  <span style={{ color: "var(--muted)" }}>·</span>
                  <span style={{ color: "var(--muted)", fontSize: 12 }}>{c.member_count} {c.member_count === 1 ? "member" : "members"}</span>
                </span>
              </button>
            ))
          )}
        </div>
        <button type="button" onClick={onClose} className="circle-picker-cancel">Cancel</button>
      </div>
    </div>
  );
}

// ─── Main editor ──────────────────────────────────────────────────────────────

export function EditorClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");
  const promptParam = searchParams.get("prompt");
  // "Expand into an entry" from a sticky: start from its text and link back to it
  const fromStickyId = editId ? null : searchParams.get("from_sticky");
  // "Write about this" from the Gazette: start from the story and link back to it
  const fromGazetteId = editId ? null : searchParams.get("gazette");
  // Shared into Inkwell from another app (/share): start from the link/text
  const sharedUrl = editId ? null : searchParams.get("shared_url");
  const sharedTitle = editId ? null : searchParams.get("shared_title");
  const sharedText = editId ? null : searchParams.get("shared_text");
  // "Write in this circle" / "Write about this" from a circle page
  const fromCircleId = editId ? null : searchParams.get("circle");
  const fromCirclePromptId = editId ? null : searchParams.get("circle_prompt");

  const [state, setState] = useState<EditorState>({
    title: "", mood: "", moodKey: null, location: "", userpicId: null, music: "", privacy: "public", customFilterId: null, tags: "", excerpt: "", category: null, seriesId: null, sensitive: false, contentWarning: "", coverImageAlt: "", publishedAt: "",
    circleId: fromCircleId, circlePromptId: fromCircleId ? fromCirclePromptId : null,
    // "This week's prompt" from the Write menu (?prompt=week), or "Write
    // from this prompt" on a prompt's page (?prompt=<id>): the card is out
    // from the start and the page stays empty.
    // "Write about this" on the birth chart page (?prompt=sky-mars) works the same way.
    writingPrompt: editId ? null : promptParam === "week" ? weeklyPrompt().id : (openPrompt(promptParam)?.id ?? (isSkyPrompt(promptParam) ? promptParam : null)),
  });
  const [myCircles, setMyCircles] = useState<MyCircle[] | null>(null);
  // "Make this the circle's prompt" (owners and moderators). Pre-ticked by
  // the circle page's "Write a prompt".
  const [circleAsPrompt, setCircleAsPrompt] = useState(!!fromCircleId && searchParams.get("circle_as_prompt") === "1");
  // Title of the prompt being answered, when it's the circle's current one.
  // The thread being answered, shown above the title.
  const [answering, setAnswering] = useState<{ title: string | null; excerpt: string | null; author: string | null } | null>(null);
  // The circle's pinned prompt, so "Pin as the circle's prompt" can say what it replaces.
  const [pinnedPrompt, setPinnedPrompt] = useState<{ id: string; title: string | null } | null>(null);
  // The entry's date as loaded, so saves only send it when the writer changes it.
  const [loadedPublishedAt, setLoadedPublishedAt] = useState("");
  // Whether the draft was already scheduled when it was opened.
  const [wasScheduled, setWasScheduled] = useState(false);
  // Player for a fediverse media link (PeerTube, Funkwhale, Castopod, Owncast),
  // looked up once by the server and saved with the entry.
  const [musicMetadata, setMusicMetadata] = useState<MusicMetadata | null>(null);
  const [musicLookup, setMusicLookup] = useState(false);
  // "Now playing" from the writer's ListenBrainz account (Settings → Listening).
  const [listenBrainzUser, setListenBrainzUser] = useState<string | null>(null);
  const [nowPlayingBusy, setNowPlayingBusy] = useState(false);
  const [nowPlayingNote, setNowPlayingNote] = useState<string | null>(null);
  // A last song too old to call "listening to": offered, not filled in.
  const [staleListen, setStaleListen] = useState<{ music: string; music_metadata: MusicMetadata } | null>(null);
  // Links already looked up, so a link with no player isn't asked about again.
  const lookedUpLinksRef = useRef<Set<string>>(new Set());
  // Only a player found for exactly the current link is saved with the entry.
  const currentMusicMetadata =
    musicMetadata && musicMetadata.source_url === state.music.trim() ? musicMetadata : null;
  const [saveStatus, setSaveStatus] = useState<SaveStatusType>("idle");
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [isMobileLayout, setIsMobileLayout] = useState(false);
  const settingsInitialized = useRef(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [hasContent, setHasContent] = useState(false);
  const [wordCount, setWordCount] = useState(0);
  const [loading, setLoading] = useState(!!editId);
  // Set when an existing entry couldn't be loaded. The form is then never
  // shown: it would be empty but still tied to the real entry, and saving it
  // would overwrite that entry with nothing.
  const [loadError, setLoadError] = useState<string | null>(null);
  const [entrySlug, setEntrySlug] = useState<string | null>(null);
  const [entryAuthor, setEntryAuthor] = useState<string | null>(null);
  const [htmlMode, setHtmlMode] = useState(false);
  const [htmlSource, setHtmlSource] = useState("");
  const [filters, setFilters] = useState<FriendFilter[]>([]);
  const [seriesOptions, setSeriesOptions] = useState<SeriesOption[]>([]);
  const [seriesLoaded, setSeriesLoaded] = useState(false);
  const [filtersLoaded, setFiltersLoaded] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [comfortMode, setComfortMode] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("inkwell-eye-comfort") === "true";
    }
    return false;
  });
  // The writer's mood icon style; a journal-wide setting, changed from the picker.
  const [moodTheme, setMoodTheme] = useState<MoodTheme>("classic");
  const [myAvatarUrl, setMyAvatarUrl] = useState<string | null>(null);
  const changeMoodTheme = useCallback((theme: MoodTheme) => {
    setMoodTheme(theme);
    fetch("/api/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ settings: { mood_theme: theme } }),
    }).catch(() => {});
  }, []);
  const [coverImageId, setCoverImageId] = useState<string | null>(null);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [coverAltOpen, setCoverAltOpen] = useState(false);

  // Newsletter state
  const [newsletterEnabled, setNewsletterEnabled] = useState(false);
  const [subscriberCount, setSubscriberCount] = useState(0);
  const [sendNewsletter, setSendNewsletter] = useState(false);
  const [newsletterSubject, setNewsletterSubject] = useState("");
  const [alreadySent, setAlreadySent] = useState(false);
  // Waiting for the writer's next newsletter digest
  const [alreadyQueued, setAlreadyQueued] = useState(false);
  // "each" (one email per post) or a digest ("weekly" / "count")
  const [newsletterMode, setNewsletterMode] = useState<"each" | "weekly" | "count">("each");
  const [digestCount, setDigestCount] = useState(3);
  const [isPlus, setIsPlus] = useState(false);
  const isPlusRef = useRef(false);
  isPlusRef.current = isPlus;
  const [hasWriterPlan, setHasWriterPlan] = useState(false);
  const [hasStripeConnect, setHasStripeConnect] = useState(false);
  const [scheduleSend, setScheduleSend] = useState(false);
  const [scheduledAt, setScheduledAt] = useState("");
  const [sendsThisMonth, setSendsThisMonth] = useState(0);
  const [sendLimit, setSendLimit] = useState(2);

  // Draft tracking
  const [isDraft, setIsDraft] = useState(!editId); // new entries start as drafts
  const [savedEntryId, setSavedEntryId] = useState<string | null>(editId);
  // The id of a draft this editor just created. Putting it in the URL changes
  // `edit`, which would otherwise reload the entry from the server and wipe
  // anything not yet saved: a chosen future date was lost this way, so the
  // next click published immediately instead of scheduling.
  const createdHereRef = useRef<string | null>(null);
  // Set once the sticky this entry grows from has loaded; sent when the entry is first created.
  const sourceStickyRef = useRef<string | null>(null);
  const gazetteStoryRef = useRef<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [storageExceeded, setStorageExceeded] = useState(false);
  // A short note about pictures being added (progress, a gallery made, a failure).
  const [pictureNote, setPictureNoteState] = useState<{ text: string; error: boolean } | null>(null);
  const pictureNoteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const setPictureNote = useCallback((text: string, error = false, sticky = false) => {
    if (pictureNoteTimer.current) clearTimeout(pictureNoteTimer.current);
    setPictureNoteState(text ? { text, error } : null);
    if (text && !error && !sticky) {
      pictureNoteTimer.current = setTimeout(() => setPictureNoteState(null), 7000);
    }
  }, []);
  // Free-plan draft limit, as the API reports it when it's reached.
  const [draftLimit, setDraftLimit] = useState(DEFAULT_DRAFT_LIMIT);
  // The signed-in writer, for links back to their journal.
  const [myUsername, setMyUsername] = useState<string | null>(null);
  // Delete / discard from the ⋯ menu.
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  // Set once the page has been published, deleted or discarded: nothing is
  // saved or backed up after that (not even as the editor closes).
  const closedRef = useRef(false);
  // The last autosave failed (so a preview would show an older version).
  const autosaveFailedRef = useRef(false);
  // False after unmount, so a save finishing late doesn't rewrite the URL of
  // whatever page the writer went to.
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);
  // The back arrow on a new page goes back where the writer came from.
  const [canGoBack, setCanGoBack] = useState(false);
  useEffect(() => {
    try {
      if (window.history.length <= 1) return;
      // Arrived by an in-app link: the page loaded first wasn't this editor.
      // (document.referrer only describes that first load.)
      const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
      const firstPath = nav?.name ? new URL(nav.name).pathname : null;
      if (firstPath && firstPath !== window.location.pathname) {
        setCanGoBack(true);
        return;
      }
      const ref = document.referrer ? new URL(document.referrer) : null;
      setCanGoBack(!!ref && ref.origin === window.location.origin);
    } catch { /* no history to go back to */ }
  }, []);

  // Poll state (Plus-only)
  const [pollEnabled, setPollEnabled] = useState(false);
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptions, setPollOptions] = useState<string[]>(["", ""]);
  const [pollClosesAt, setPollClosesAt] = useState("");
  const [existingPollId, setExistingPollId] = useState<string | null>(null);
  const [pollLocked, setPollLocked] = useState(false); // locked after votes received

  // Cross-post state
  interface FediverseAccountForCrosspost {
    id: string;
    domain: string;
    remote_username: string;
    remote_acct: string;
    remote_display_name: string | null;
    remote_avatar_url: string | null;
    token_scope: string | null;
    kind?: "mastodon" | "bluesky";
  }
  const [fediverseAccounts, setFediverseAccounts] = useState<FediverseAccountForCrosspost[]>([]);
  const [crosspostTo, setCrosspostTo] = useState<Set<string>>(new Set());

  // Circle embed picker
  const [circlePickerOpen, setCirclePickerOpen] = useState(false);
  // Link embed picker
  const [linkEmbedOpen, setLinkEmbedOpen] = useState(false);
  // Photo gallery editor
  const [sketchOpen, setSketchOpen] = useState(false);
  const [galleryEditorOpen, setGalleryEditorOpen] = useState(false);
  const [editingGalleryAttrs, setEditingGalleryAttrs] = useState<PhotoGalleryAttrs | undefined>();

  // Debug overlay + BubbleMenu tracking
  const [bubbleVisible, setBubbleVisible] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [debugMode, setDebugMode] = useState(false);
  const shouldShowLogsRef = useRef<string[]>([]);
  const [shouldShowLogs, setShouldShowLogs] = useState<string[]>([]);
  const handleShouldShowLog = useCallback((msg: string) => {
    const ts = new Date().toLocaleTimeString("en-US", { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" });
    shouldShowLogsRef.current = [`${ts} ${msg}`, ...shouldShowLogsRef.current.slice(0, 7)];
    setShouldShowLogs([...shouldShowLogsRef.current]);
  }, []);

  useEffect(() => {
    setIsTouchDevice(window.matchMedia("(pointer: coarse)").matches);
    const params = new URLSearchParams(window.location.search);
    if (params.get("debug") === "1") {
      setDebugMode(true);
      sessionStorage.setItem("inkwell-editor-debug", "1");
    } else if (sessionStorage.getItem("inkwell-editor-debug") === "1") {
      setDebugMode(true);
    }
  }, []);

  const coverFileRef = useRef<HTMLInputElement>(null);
  const floatingImageRef = useRef<HTMLInputElement>(null);

  // ── Autosave refs ──────────────────────────────────────────────────────────
  const hasUnsavedChanges = useRef(false);
  // Bumped on every edit, so an autosave that finishes can tell whether the
  // writer typed while it was in flight.
  const editRevisionRef = useRef(0);
  const autosaveDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autosaveMaxRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const localSaveRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autosaveDisabled = useRef(false);
  const autosavingRef = useRef(false); // guard against concurrent autosaves
  const editorLoadedRef = useRef(false); // suppress autosave during initial load
  const [recoveryData, setRecoveryData] = useState<RecoveryData | null>(null);

  // "/" menu, link box, and the keys the editor offers them first
  const [slash, setSlash] = useState<SlashState | null>(null);
  const [slashIndex, setSlashIndex] = useState(0);
  const [linkOpen, setLinkOpen] = useState(false);
  const slashChangeRef = useRef<(next: SlashState | null) => void>(() => {});
  const menuKeyRef = useRef<(event: KeyboardEvent) => boolean>(() => false);
  const openLinkRef = useRef<() => void>(() => {});
  slashChangeRef.current = (next) => {
    setSlash(next);
    setSlashIndex(0);
  };
  // A published entry with edits that aren't saved yet (drafts autosave).
  const [dirty, setDirty] = useState(false);
  // Wide page: the writing column fills the window instead of keeping a
  // readable line length. Remembered per browser.
  const [widePage, setWidePage] = useState(false);
  const [metaOpen, setMetaOpen] = useState(false);
  // True while writing in the entry itself; on a phone the formatting
  // toolbar then sits just above the keyboard instead of at the top.
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    try { setWidePage(localStorage.getItem("inkwell-editor-wide") === "1"); } catch { /* private mode */ }
  }, []);
  const toggleWidePage = useCallback(() => {
    setWidePage((prev) => {
      const next = !prev;
      try { localStorage.setItem("inkwell-editor-wide", next ? "1" : "0"); } catch { /* private mode */ }
      return next;
    });
  }, []);

  // @Mention autocomplete state
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [mentionUsers, setMentionUsers] = useState<{ id: string; username: string; display_name: string; avatar_url: string | null }[]>([]);
  const [mentionIndex, setMentionIndex] = useState(0);
  const [mentionPos, setMentionPos] = useState<{ top: number; left: number } | null>(null);
  const mentionDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const editorWrapRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLTextAreaElement | null>(null);
  // The title grows with its text (for browsers without field-sizing).
  useLayoutEffect(() => {
    const el = titleRef.current;
    if (!el || CSS.supports?.("field-sizing", "content")) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [state.title, loading, loadError]);

  // Settings panel defaults to CLOSED. On desktop, restore the user's
  // previously-opened state from localStorage. On mobile, never auto-open —
  // the bottom sheet is always a deliberate action, not a remembered preference.
  useEffect(() => {
    if (settingsInitialized.current) return;
    settingsInitialized.current = true;
    if (typeof window === "undefined") return;
    if (window.innerWidth < 768) return;
    if (localStorage.getItem("inkwell-editor-panel") === "open") {
      setShowSettings(true);
    }
  }, []);

  // Upload an image file: resize, upload to API, insert into editor
  const uploadImage = useCallback(async (file: File, ed: Editor | null) => {
    if (!ed) return;
    setIsUploadingImage(true);
    setPictureNote(addingLabel(1), false, true);
    try {
      const result = await uploadImageFile(file);
      if (!result.ok) {
        if (result.storageFull) {
          setStorageExceeded(true);
          setPictureNote(result.message, true);
        } else {
          setPictureNote(result.message, true);
        }
        return;
      }
      setPictureNote("");
      // Insert using the API URL (served from Phoenix backend)
      const imageUrl = `${window.location.origin}${result.url}`;
      const at = pictureInsertPoint(ed.state);
      if (at === null) ed.chain().focus().insertPicture({ src: imageUrl }).run();
      else ed.chain().focus().insertContentAt(at, { type: "image", attrs: { src: imageUrl, alt: null } }).run();
    } finally {
      setIsUploadingImage(false);
    }
  }, [setPictureNote]);

  // Several pictures dropped or pasted at once: two go in one after the
  // other; three or more become a photo gallery (up to the gallery limit).
  const addDroppedPictures = useCallback(async (files: File[], ed: Editor | null) => {
    if (!ed || files.length === 0) return;
    if (files.length < GALLERY_FROM) {
      for (const f of files) await uploadImage(f, ed);
      return;
    }
    const limit = isPlusRef.current ? 20 : 6;
    const toUpload = files.slice(0, limit);
    setIsUploadingImage(true);
    setPictureNote(addingLabel(toUpload.length), false, true);
    try {
      const result = await uploadImageBatch(toUpload);
      if (!result.ok) {
        if (result.storageFull) setStorageExceeded(true);
        setPictureNote(result.message, true);
        return;
      }
      const gallery = {
        layout: "grid" as const,
        columns: toUpload.length === 4 ? 2 : 3,
        photos: result.ids.map((imageId, order) => ({ imageId, caption: "", alt: "", order })),
      };
      const at = pictureInsertPoint(ed.state);
      if (at === null) ed.chain().focus().insertPhotoGallery(gallery).run();
      else ed.chain().focus().insertContentAt(at, { type: "photoGallery", attrs: gallery }).run();
      setPictureNote(
        files.length > limit
          ? `Made a gallery of the first ${limit} pictures (a gallery holds ${limit}${isPlusRef.current ? "" : ", or 20 with Plus"}). Click it to add captions.`
          : "Made a photo gallery. Click it to add captions, descriptions or change the layout.",
      );
    } finally {
      setIsUploadingImage(false);
    }
  }, [uploadImage, setPictureNote]);

  // Detect @mention in TipTap editor content
  const detectMentionInEditor = useCallback((e: Editor) => {
    const { state } = e;
    const { from } = state.selection;
    const text = state.doc.textBetween(Math.max(0, from - 50), from, "\n");

    let i = text.length - 1;
    while (i >= 0) {
      const ch = text[i];
      if (ch === "@") {
        if (i === 0 || /\s/.test(text[i - 1])) {
          const query = text.substring(i + 1);
          if (/^[a-zA-Z0-9_-]*$/.test(query) && query.length >= 1) {
            setMentionQuery(query);
            setMentionIndex(0);
            try {
              const coords = e.view.coordsAtPos(from);
              const wrapRect = editorWrapRef.current?.getBoundingClientRect();
              if (wrapRect) {
                setMentionPos({
                  top: coords.top - wrapRect.top + 24,
                  left: coords.left - wrapRect.left,
                });
              }
            } catch { /* coords may fail at edge positions */ }

            if (mentionDebounceRef.current) clearTimeout(mentionDebounceRef.current);
            mentionDebounceRef.current = setTimeout(async () => {
              try {
                const res = await fetch(`/api/users/mention-search?q=${encodeURIComponent(query)}`);
                const data = await res.json();
                setMentionUsers(data.data || []);
              } catch {
                setMentionUsers([]);
              }
            }, 200);
            return;
          }
        }
        break;
      }
      if (/\s/.test(ch)) break;
      i--;
    }
    setMentionQuery(null);
    setMentionUsers([]);
  }, []);

  // Insert selected mention into TipTap
  const insertMention = useCallback((userIndex?: number) => {
    if (!editorRef.current || mentionQuery === null || mentionUsers.length === 0) return;
    const ed = editorRef.current;
    const user = mentionUsers[userIndex ?? mentionIndex];
    if (!user) return;

    const { from } = ed.state.selection;
    const atPos = from - mentionQuery.length - 1;

    ed.chain()
      .focus()
      .deleteRange({ from: atPos, to: from })
      .insertContent(`@${user.username} `)
      .run();

    setMentionQuery(null);
    setMentionUsers([]);
  }, [mentionQuery, mentionUsers, mentionIndex]);

  const insertMentionRef = useRef(insertMention);
  insertMentionRef.current = insertMention;

  const editorRef = useRef<Editor | null>(null);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ link: false }),
      Placeholder.configure({
        // The first line of an empty entry invites writing; an empty line
        // you're on later says how to add a heading, list or picture.
        showOnlyCurrent: true,
        placeholder: ({ editor: ed, node, pos }) => {
          if (ed.isEmpty) return "What's on your mind today?";
          if (node.type.name !== "paragraph") return "";
          try {
            if (ed.state.doc.resolve(pos).depth !== 0) return "";
          } catch {
            return "";
          }
          return "Type / for a list, heading, picture…";
        },
      }),
      Link.extend({ inclusive() { return false; } }).configure({ openOnClick: false, defaultProtocol: "https", HTMLAttributes: { rel: "noopener noreferrer" } }),
      Picture,
      CharacterCount.configure({ limit: 100_000 }),
      // New extensions
      Underline,
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Typography,
      Subscript,
      Superscript,
      Table.configure({ resizable: false }),
      TableRow,
      TableCell,
      TableHeader,
      TaskList,
      TaskItem.configure({ nested: true }),
      Spacing,
      EditorMenus.configure({
        onSlash: (next) => slashChangeRef.current(next),
        onKeyDown: (event) => menuKeyRef.current(event),
        onLinkShortcut: () => openLinkRef.current(),
        onMoveBlock: (direction) => (editorRef.current ? moveBlock(editorRef.current, direction) : false),
      }),
      CircleEmbed,
      LinkEmbed,
      PhotoGallery.configure({
        onEdit: (attrs: PhotoGalleryAttrs) => {
          setEditingGalleryAttrs(attrs);
          setGalleryEditorOpen(true);
        },
      }),
    ],
    editorProps: {
      attributes: { class: "prose-entry focus:outline-none", "aria-label": "Entry", spellcheck: "true" },
      // Google Docs, Word and web pages: keep the writing and its formatting,
      // drop their colours, fonts, stray bullets and spacing.
      transformPastedHTML: (html) => cleanPastedHtml(html),
      // Keep the line being typed clear of the phone toolbar and the top bar.
      scrollMargin: { top: 72, bottom: 72, left: 0, right: 0 },
      scrollThreshold: { top: 72, bottom: 72, left: 0, right: 0 },
      handleDrop: (view, event, _slice, moved) => {
        if (moved) return false;
        const files = imageFilesFrom(event.dataTransfer);
        if (files.length === 0) return false;
        event.preventDefault();
        // Put the pictures where they were dropped, not where the cursor was.
        const at = view.posAtCoords({ left: event.clientX, top: event.clientY });
        if (at) {
          const { state } = view;
          const pos = Math.min(at.pos, state.doc.content.size);
          view.dispatch(state.tr.setSelection(Selection.near(state.doc.resolve(pos))));
        }
        document.dispatchEvent(new CustomEvent("inkwell-image-drop", { detail: { files } }));
        return true;
      },
      handlePaste: (_view, event) => {
        const items = event.clipboardData?.items;
        if (!items) return false;

        // 1. Pictures first (screenshots, copied images, copied files)
        const pastedImages = imageFilesFrom(event.clipboardData);
        if (pastedImages.length > 0) {
          event.preventDefault();
          document.dispatchEvent(new CustomEvent("inkwell-image-drop", { detail: { files: pastedImages } }));
          return true;
        }

        // 2. Check for Markdown in plain text paste
        const html = event.clipboardData?.getData("text/html");
        const text = event.clipboardData?.getData("text/plain");

        // If clipboard has rich HTML (not just a plain-text wrapper), let TipTap handle it
        if (html && !isPlainTextHtml(html)) return false;

        // If plain text looks like Markdown, convert and insert as rich content
        if (text && isMarkdown(text)) {
          event.preventDefault();
          const converted = markdownToHtml(text);
          editorRef.current?.commands.insertContent(converted);
          return true;
        }

        return false;
      },
    },
    onUpdate: ({ editor }) => {
      setHasContent(!!editor.getText().trim());
      setWordCount(editor.storage.characterCount.words());
      detectMentionInEditor(editor);
      // Don't trigger autosave during initial content load
      if (editorLoadedRef.current) {
        hasUnsavedChanges.current = true; editRevisionRef.current += 1;
        setDirty(true);
        scheduleLocalSave();
        scheduleAutosave();
      }
    },
  });

  // Keep editorRef in sync
  editorRef.current = editor;

  // Writing in the entry (not the title, tags or a menu). A blur waits a
  // moment: tapping a toolbar menu briefly takes focus, and the toolbar
  // shouldn't jump back to the top in the middle of that tap.
  useEffect(() => {
    if (!editor) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const onFocus = () => { if (timer) clearTimeout(timer); setTyping(true); };
    const onBlur = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        const active = document.activeElement;
        if (editor.isFocused || active?.closest(".editor-toolbar-container, .editor-toolbar-menu, .link-popover, .slash-menu")) return;
        setTyping(false);
      }, 250);
    };
    editor.on("focus", onFocus);
    editor.on("blur", onBlur);
    return () => {
      if (timer) clearTimeout(timer);
      editor.off("focus", onFocus);
      editor.off("blur", onBlur);
    };
  }, [editor]);

  // iOS lays the keyboard over the page and only scrolls the cursor into
  // what's left of the screen; keep it above the toolbar sitting on the
  // keyboard too.
  useEffect(() => {
    if (!editor || !isMobileLayout) return;
    const keepCaretVisible = () => {
      const vv = window.visualViewport;
      if (!vv || !document.documentElement.hasAttribute("data-keyboard")) return;
      try {
        const caret = editor.view.coordsAtPos(editor.state.selection.head);
        const limit = vv.offsetTop + vv.height - 64;
        if (caret.bottom > limit) window.scrollBy(0, caret.bottom - limit + 12);
      } catch { /* position unavailable */ }
    };
    editor.on("selectionUpdate", keepCaretVisible);
    editor.on("update", keepCaretVisible);
    return () => {
      editor.off("selectionUpdate", keepCaretVisible);
      editor.off("update", keepCaretVisible);
    };
  }, [editor, isMobileLayout]);

  // Upload a cover image: resize, upload to API, store ID
  const uploadCoverImage = useCallback(async (file: File) => {
    setIsUploadingCover(true);
    try {
      const dataUri = await resizeEntryImage(file);
      const res = await fetch("/api/images", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: dataUri }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        const code = (err as { error?: string }).error;
        if (code === "storage_limit_exceeded") {
          setStorageExceeded(true);
          return;
        }
        throw new Error(code ?? "Upload failed");
      }
      const { data } = await res.json();
      // A new picture needs its own description.
      setState((st) => ({ ...st, coverImageAlt: "" }));
      setCoverImageId(data.id);
    } catch (err) {
      alert(`Cover upload failed: ${err instanceof Error ? err.message : "Unknown error"}`);
    } finally {
      setIsUploadingCover(false);
    }
  }, []);

  // Listen for custom image drop/paste events
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail ?? {};
      const files: File[] = detail.files ?? (detail.file ? [detail.file] : []);
      if (files.length > 0 && editor) addDroppedPictures(files, editor);
    };
    document.addEventListener("inkwell-image-drop", handler);
    return () => document.removeEventListener("inkwell-image-drop", handler);
  }, [editor, addDroppedPictures]);

  // Focus mode: add body class for CSS Nav hiding + Esc to exit
  useEffect(() => {
    if (focusMode) {
      document.body.setAttribute("data-focus-mode", "true");
    } else {
      document.body.removeAttribute("data-focus-mode");
    }
    return () => { document.body.removeAttribute("data-focus-mode"); };
  }, [focusMode]);

  useEffect(() => {
    if (!focusMode) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFocusMode(false);
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [focusMode]);

  // Eye comfort mode: sync body class + localStorage + persist to DB on toggle
  const comfortModeInitialized = useRef(false);
  useEffect(() => {
    document.body.classList.toggle("eye-comfort", comfortMode);
    localStorage.setItem("inkwell-eye-comfort", comfortMode ? "true" : "false");
    // Skip DB persist on initial mount — only persist user-initiated toggles
    if (!comfortModeInitialized.current) {
      comfortModeInitialized.current = true;
      return;
    }
    fetch("/api/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ settings: { eye_comfort_mode: comfortMode } }),
    }).catch(() => {});
  }, [comfortMode]);

  // Fetch filters when privacy is set to "custom"
  useEffect(() => {
    if (state.privacy !== "custom" || filtersLoaded) return;
    (async () => {
      try {
        const res = await fetch("/api/filters");
        if (res.ok) {
          const { data } = await res.json();
          setFilters(data ?? []);
        }
      } catch {
        // ignore
      } finally {
        setFiltersLoaded(true);
      }
    })();
  }, [state.privacy, filtersLoaded]);

  // New accounts that link to other sites see a note about how that's treated
  // (nofollow, not indexed, promotional accounts removed) — said at the moment
  // it matters, which is what actually deters SEO spam.
  const [accountCreatedAt, setAccountCreatedAt] = useState<string | null>(null);
  const [accountVouched, setAccountVouched] = useState(false);
  const [hasOutsideLink, setHasOutsideLink] = useState(false);
  useEffect(() => {
    if (!editor) return;
    // Linked or pasted as plain text — both count.
    const outside = /https?:\/\/(?!(www\.)?inkwell\.social)/i;
    const check = () => setHasOutsideLink(outside.test(editor.getHTML()) || outside.test(editor.getText()));
    check();
    editor.on("update", check);
    return () => {
      editor.off("update", check);
    };
  }, [editor]);
  const isNewAccount =
    !accountVouched &&
    !!accountCreatedAt && Date.now() - new Date(accountCreatedAt).getTime() < 30 * 24 * 60 * 60 * 1000;

  // Fetch newsletter + user info eagerly on mount
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/me");
        if (res.ok) {
          const { data } = await res.json();
          setNewsletterEnabled(!!data?.newsletter_enabled);
          setAccountCreatedAt(data?.created_at ?? null);
          setAccountVouched(!!data?.vouched);
          setSubscriberCount(data?.subscriber_count ?? 0);
          setIsPlus((data?.subscription_tier ?? "free") === "plus");
          setHasWriterPlan(!!data?.has_writer_plan);
          setHasStripeConnect(!!data?.stripe_connect_enabled);
          setSendsThisMonth(data?.sends_this_month ?? 0);
          setSendLimit(data?.send_limit ?? 2);
          setNewsletterMode(data?.newsletter_mode ?? "each");
          setDigestCount(data?.newsletter_digest_count ?? 3);
          setMoodTheme(normalizeMoodTheme(data?.settings?.mood_theme));
          setListenBrainzUser(data?.settings?.listenbrainz_username ?? null);
          setMyAvatarUrl(data?.avatar_url ?? null);
          setMyUsername(data?.username ?? null);
          // Sync eye comfort from server (cross-device sync)
          const serverComfort = !!data?.settings?.eye_comfort_mode;
          if (serverComfort !== comfortMode) setComfortMode(serverComfort);
        }
      } catch {
        // ignore
      }
    })();
  }, []);

  // Fetch linked fediverse accounts for cross-posting
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/auth/fediverse/accounts");
        if (res.ok) {
          const { data } = await res.json();
          setFediverseAccounts(data ?? []);
        }
      } catch {
        // ignore
      }
    })();
  }, []);

  // The writer's circles, for "Post in a circle"
  useEffect(() => {
    let cancelled = false;
    fetch("/api/my-circles")
      .then((res) => (res.ok ? res.json() : { data: [] }))
      .then((d: { data?: MyCircle[] }) => {
        if (!cancelled) setMyCircles((d.data ?? []).map((c) => ({ id: c.id, name: c.name, slug: c.slug, viewer_role: c.viewer_role })));
      })
      .catch(() => !cancelled && setMyCircles([]));
    return () => { cancelled = true; };
  }, []);

  const circleSlug = myCircles?.find((c) => c.id === state.circleId)?.slug;
  const circleRole = myCircles?.find((c) => c.id === state.circleId)?.viewer_role ?? null;

  // The thread this entry answers.
  useEffect(() => {
    if (!state.circleId || !state.circlePromptId) {
      setAnswering(null);
      return;
    }
    let cancelled = false;
    fetch(`/api/circles/${state.circleId}/threads/${state.circlePromptId}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (cancelled) return;
        const p = d?.data?.prompt;
        setAnswering(p ? { title: p.title, excerpt: p.excerpt, author: p.author?.display_name || p.author?.username || null } : null);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [state.circleId, state.circlePromptId]);

  // The circle's pinned prompt (only matters to owners and moderators).
  useEffect(() => {
    if (!circleSlug || !["owner", "moderator"].includes(circleRole ?? "")) {
      setPinnedPrompt(null);
      return;
    }
    let cancelled = false;
    fetch(`/api/circles/${encodeURIComponent(circleSlug)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (cancelled) return;
        const p = d?.data?.prompt;
        setPinnedPrompt(p ? { id: p.id, title: p.title } : null);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [circleSlug, circleRole]);

  // Fetch series options eagerly on mount
  useEffect(() => {
    if (seriesLoaded) return;
    (async () => {
      try {
        const res = await fetch("/api/series");
        if (res.ok) {
          const { data } = await res.json();
          setSeriesOptions((data ?? []).map((s: SeriesOption) => ({ id: s.id, title: s.title, entry_count: s.entry_count })));
        }
      } catch {
        // ignore
      } finally {
        setSeriesLoaded(true);
      }
    })();
  }, [seriesLoaded]);

  // Mark editor ready for new entries (no editId = no load fetch)
  useEffect(() => {
    if (!editId && editor) {
      editorLoadedRef.current = true;
    }
  }, [editId, editor]);

  // Load existing entry when editing
  useEffect(() => {
    if (!editId || !editor) return;
    if (editId === createdHereRef.current) return;

    let cancelled = false;
    (async () => {
      try {
        let res = await fetch(`/api/entries/${editId}`);
        // A busy moment (rate limit, API restarting): wait and try once more.
        if (res.status === 429 || res.status >= 500) {
          await new Promise((r) => setTimeout(r, 2500));
          if (cancelled) return;
          res = await fetch(`/api/entries/${editId}`);
        }
        if (!res.ok) {
          throw new Error(
            res.status === 404
              ? "This entry doesn't exist any more, or it isn't yours to edit."
              : "We couldn't load this entry just now. Nothing has been changed."
          );
        }
        const { data: entry } = await res.json();
        if (cancelled) return;

        // Stickies are edited on the sticky itself, not in the editor
        if (entry.kind === "sticky") {
          router.replace(`/${entry.author?.username}/${entry.slug}`);
          return;
        }

        // Populate form state
        setState({
          title: entry.title ?? "",
          mood: entry.mood ?? "",
          moodKey: entry.mood_key ?? null,
          location: entry.location ?? "",
          userpicId: entry.user_icon_id ?? null,
          music: entry.music ?? "",
          privacy: entry.privacy ?? "public",
          customFilterId: entry.custom_filter_id ?? null,
          tags: Array.isArray(entry.tags) ? entry.tags.join(", ") : (entry.tags ?? ""),
          // Only an excerpt the writer wrote goes in the field. A generated one
          // stays a placeholder: sending it back froze it at the first save.
          excerpt: entry.excerpt_custom ? (entry.excerpt ?? "") : "",
          category: entry.category ?? null,
          seriesId: entry.series_id ?? null,
          sensitive: entry.sensitive ?? false,
          contentWarning: entry.content_warning ?? "",
          coverImageAlt: entry.cover_image_alt ?? "",
          publishedAt: toLocalInput(entry.scheduled_at || entry.published_at),
          circleId: entry.circle_id ?? null,
          circlePromptId: entry.circle_prompt_id ?? null,
          writingPrompt: entry.writing_prompt ?? null,
        });
        setCircleAsPrompt(!!entry.is_circle_prompt);
        setLoadedPublishedAt(toLocalInput(entry.scheduled_at || entry.published_at));
        setWasScheduled(!!entry.scheduled_at);
        // Loading the cover isn't an edit.
        prevCoverRef.current = entry.cover_image_id ?? null;
        setCoverImageId(entry.cover_image_id ?? null);
        setMusicMetadata(entry.music_metadata ?? null);
        setAlreadySent(!!entry.newsletter_sent_at);
        setAlreadyQueued(!!entry.newsletter_queued_at);

        // Load existing poll data
        if (entry.poll) {
          setPollEnabled(true);
          setExistingPollId(entry.poll.id);
          setPollQuestion(entry.poll.question);
          setPollOptions(entry.poll.options.map((o: { label: string }) => o.label));
          setPollClosesAt(entry.poll.closes_at ? entry.poll.closes_at.slice(0, 16) : "");
          setPollLocked(entry.poll.total_votes > 0);
        }

        // Store slug + author for redirect after save
        setEntrySlug(entry.slug ?? null);
        setEntryAuthor(entry.author?.username ?? null);

        // Track draft status
        setIsDraft(entry.status === "draft");
        setSavedEntryId(entry.id);

        // Populate editor: prefer body_raw (Tiptap JSON) over body_html
        // If body_raw is null, this was saved in HTML mode — start in HTML mode
        // Loading isn't an edit: no update event, so nothing is marked unsaved.
        if (entry.body_raw && typeof entry.body_raw === "object" && entry.body_raw.type) {
          editor.commands.setContent(entry.body_raw, { emitUpdate: false });
          setHasContent(!!editor.getText().trim());
          setWordCount(editor.storage.characterCount.words());
        } else if (entry.body_html && entry.entry_source === "import") {
          // Imported posts have HTML but were never edited here; open them
          // in the normal editor rather than as raw HTML source.
          editor.commands.setContent(entry.body_html, { emitUpdate: false });
          setHasContent(!!editor.getText().trim());
          setWordCount(editor.storage.characterCount.words());
        } else if (entry.body_html) {
          // No body_raw means this was written in HTML mode
          setHtmlMode(true);
          setHtmlSource(entry.body_html);
          setHasContent(!!entry.body_html.trim());
        }
        // A backup of this entry from this browser, if it's newer than the
        // saved entry and different from it. (An older one would bring back
        // words since replaced; an identical one is nothing to recover.)
        const backup = readRecovery(entry.id);
        if (backup) {
          const savedAt = parseServerTime(entry.updated_at);
          const loadedBody = entry.body_raw || entry.entry_source === "import" ? editor.getHTML() : (entry.body_html ?? "");
          const backupBody = backup.htmlMode ? backup.htmlSource : backup.bodyHtml;
          const same = (backup.title ?? "") === (entry.title ?? "") && backupBody === loadedBody;
          if (same || (savedAt !== null && backup.timestamp <= savedAt)) removeRecovery(entry.id);
          else setRecoveryData(backup);
        }
        // Mark load complete — subsequent editor changes trigger autosave
        editorLoadedRef.current = true;
      } catch (err) {
        console.error("Failed to load entry for editing:", err);
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : "We couldn't load this entry just now. Nothing has been changed.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, [editId, editor]);

  // Expanding a sticky: its text becomes the start of the entry, its tags carry over
  useEffect(() => {
    if (!fromStickyId || !editor || sourceStickyRef.current) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/entries/${fromStickyId}`);
        if (!res.ok) return;
        const { data: sticky } = await res.json();
        if (cancelled || sticky?.kind !== "sticky") return;
        sourceStickyRef.current = sticky.id;
        // Prefilled, not written: no update event, so no draft until the writer adds something.
        editor.commands.setContent(sticky.body_html || "", { emitUpdate: false });
        setHasContent(!!editor.getText().trim());
        setWordCount(editor.storage.characterCount.words());
        if (Array.isArray(sticky.tags) && sticky.tags.length > 0) {
          setState((s) => ({ ...s, tags: s.tags || sticky.tags.join(", ") }));
        }
      } catch {
        /* start from a blank page */
      }
    })();
    return () => { cancelled = true; };
  }, [fromStickyId, editor]);

  // Writing about a Gazette story: quote its headline and link it at the top
  useEffect(() => {
    if (!fromGazetteId || !editor || gazetteStoryRef.current) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/gazette/stories/${encodeURIComponent(fromGazetteId)}`);
        if (!res.ok) return;
        const { data: story } = await res.json();
        if (cancelled || !story?.id || editor.getText().trim()) return;
        gazetteStoryRef.current = story.id;
        const esc = (t: string) =>
          t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
        const publisher = story.provider_name || new URL(story.url).hostname.replace(/^www\./, "");
        const deck = story.description ? `<p>${esc(story.description)}</p>` : "";
        editor.commands.setContent(
          `<blockquote><p><strong>${esc(story.title)}</strong></p>${deck}` +
            `<p><a href="${esc(story.url)}">Read it at ${esc(publisher)}</a></p></blockquote><p data-spacing="tight"></p>`,
          { emitUpdate: false },
        );
        editor.commands.focus("end");
        setHasContent(true);
        setWordCount(editor.storage.characterCount.words());
      } catch {
        /* start from a blank page */
      }
    })();
    return () => { cancelled = true; };
  }, [fromGazetteId, editor]);

  // Shared into Inkwell: quote what was shared, with its link, at the top
  const sharedAppliedRef = useRef(false);
  useEffect(() => {
    if (!editor || sharedAppliedRef.current || !(sharedUrl || sharedText || sharedTitle)) return;
    if (editor.getText().trim()) return;
    sharedAppliedRef.current = true;
    const esc = (t: string) =>
      t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const safeUrl = sharedUrl && /^https?:\/\//i.test(sharedUrl) ? sharedUrl : null;
    const parts: string[] = [];
    if (sharedTitle) parts.push(`<p><strong>${esc(sharedTitle)}</strong></p>`);
    if (sharedText) parts.push(`<p>${esc(sharedText)}</p>`);
    if (safeUrl) {
      let host = safeUrl;
      try { host = new URL(safeUrl).hostname.replace(/^www\./, ""); } catch { /* keep the url */ }
      parts.push(`<p><a href="${esc(safeUrl)}">${esc(host)}</a></p>`);
    }
    editor.commands.setContent(`<blockquote>${parts.join("")}</blockquote><p data-spacing="tight"></p>`, { emitUpdate: false });
    editor.commands.focus("end");
    setHasContent(true);
    setWordCount(editor.storage.characterCount.words());
  }, [editor, sharedUrl, sharedTitle, sharedText]);

  // Apply writing prompt for first-time users from onboarding
  // A first-entry prompt (from the last screen of onboarding) is shown as a
  // card above the page; the page itself starts empty.
  const [firstPrompt, setFirstPrompt] = useState<number | null>(null);
  const promptApplied = useRef(false);
  useEffect(() => {
    if (editId || !editor || promptApplied.current) return;
    if (promptParam === "halloween" || promptParam === "holidays") {
      // A treat from the trick-or-treat pumpkin, or a door of December's
      // advent calendar (components/seasonal).
      const n = Number(searchParams.get("n"));
      const treat = promptParam === "halloween" ? halloweenPrompt(n) : holidayPrompt(n);
      if (!treat) return;
      promptApplied.current = true;
      setState((s) => ({ ...s, title: treat.title, tags: s.tags || promptParam }));
      editor.commands.setContent(`<p data-spacing="tight"><em>${treat.body}</em></p><p data-spacing="tight"></p>`, { emitUpdate: false });
      editor.commands.focus("end");
      setHasContent(!!editor.getText().trim());
      setWordCount(editor.storage.characterCount.words());
      return;
    }
    if (promptParam === "week" || openPrompt(promptParam)) {
      // A writing prompt: the card is already out (see the initial state).
      promptApplied.current = true;
      trackFeature("writing_prompts");
      return;
    }
    if (isSkyPrompt(promptParam)) {
      // From the birth chart page: its card is out too.
      promptApplied.current = true;
      trackFeature("chart_write");
      return;
    }
    if (promptParam !== "welcome") return;
    promptApplied.current = true;
    const n = searchParams.get("n");
    setFirstPrompt(firstEntryPrompt(n === null ? null : Number(n)).index);
  }, [promptParam, editId, editor, searchParams]);

  const update = (patch: Partial<EditorState>) => {
    setState((s) => ({ ...s, ...patch }));
    markUnsaved();
    scheduleAutosave();
  };

  // The writing prompt card. Taking a prompt out on a blank new page isn't
  // an edit (nothing is saved until there's something on the page); on a
  // saved entry it is, so the mark is saved with it.
  const setWritingPrompt = (id: string | null) => {
    if (savedEntryId || createdHereRef.current || pageHasSubstance()) update({ writingPrompt: id });
    else setState((s) => ({ ...s, writingPrompt: id }));
  };
  const openWritingPrompt = () => {
    trackFeature("writing_prompts");
    setFirstPrompt(null);
    setWritingPrompt(weeklyPrompt().id);
  };

  // Fills Listening to with what the writer is playing on ListenBrainz (or,
  // when nothing is, their last song, and says so).
  const fillNowPlaying = async () => {
    setNowPlayingBusy(true);
    setNowPlayingNote(null);
    setStaleListen(null);
    try {
      const res = await fetch("/api/me/listenbrainz");
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.data) {
        setNowPlayingNote(json.error || "Couldn't reach ListenBrainz. Try again in a moment.");
        return;
      }
      const d = json.data as { music: string; music_metadata: MusicMetadata; playing_now: boolean; listened_at: string | null };
      const mins = d.listened_at ? Math.round((Date.now() - new Date(d.listened_at).getTime()) / 60000) : null;
      const when =
        mins === null ? "" :
        mins < 2 ? " just now" :
        mins < 60 ? ` ${mins} minutes ago` :
        mins < 60 * 24 ? ` ${Math.round(mins / 60) === 1 ? "an hour" : `${Math.round(mins / 60)} hours`} ago` :
        ` ${Math.round(mins / 1440) === 1 ? "yesterday" : `${Math.round(mins / 1440)} days ago`}`;
      // Over two hours ago isn't what they're listening to: ask first.
      if (!d.playing_now && (mins === null || mins > 120)) {
        setStaleListen({ music: d.music, music_metadata: d.music_metadata });
        setNowPlayingNote(`Nothing's playing on ListenBrainz right now. The last song you played was ${d.music}${when ? `,${when}` : ""}.`);
        return;
      }
      setMusicMetadata(d.music_metadata);
      update({ music: d.music });
      if (!d.playing_now) {
        setNowPlayingNote(`Nothing's playing right now, so this is the last song you listened to (${when.trim()}).`);
      }
    } catch {
      setNowPlayingNote("Couldn't reach ListenBrainz. Try again in a moment.");
    } finally {
      setNowPlayingBusy(false);
    }
  };

  // ── Autosave: localStorage backup ──────────────────────────────────────────

  // Whether there's anything on the page worth keeping as a new draft: a
  // title, some words, a picture or an embed. A page with none of these
  // isn't autosaved (typing a letter and deleting it, or choosing a mood on
  // a blank page, used to leave an "Untitled draft" behind).
  const pageHasSubstance = useCallback((): boolean => {
    if (state.title.trim() || coverImageId) return true;
    if (htmlMode) return htmlHasWords(htmlSource);
    if (!editor) return false;
    if (editor.getText().trim()) return true;
    let found = false;
    editor.state.doc.descendants((node) => {
      if (found) return false;
      if (["image", "photoGallery", "circleEmbed", "linkEmbed", "table"].includes(node.type.name)) found = true;
      return !found;
    });
    return found;
  }, [state.title, coverImageId, htmlMode, htmlSource, editor]);

  // The latest of a few values, for timers and the unmount cleanup, which
  // otherwise see the render that scheduled them.
  const draftInfoRef = useRef({ isDraft, savedEntryId, pageHasSubstance });
  draftInfoRef.current = { isDraft, savedEntryId, pageHasSubstance };
  // The id this page saves to (a draft autosave just created counts).
  const currentEntryId = () => draftInfoRef.current.savedEntryId ?? createdHereRef.current;

  const writeLocalRecovery = useCallback(() => {
    if (closedRef.current) return;
    const entryId = savedEntryId ?? createdHereRef.current;
    try {
      if (!entryId && !pageHasSubstance()) {
        // Nothing worth keeping on a new page.
        removeRecovery(null);
        return;
      }
      const data: RecoveryData = {
        entryId,
        title: state.title,
        bodyHtml: htmlMode ? htmlSource : (editor?.getHTML() ?? ""),
        bodyRaw: htmlMode ? null : (editor?.getJSON() ?? null),
        mood: state.mood,
        moodKey: state.moodKey,
        location: state.location,
        userpicId: state.userpicId,
        music: state.music,
        privacy: state.privacy,
        customFilterId: state.customFilterId,
        tags: state.tags,
        excerpt: state.excerpt,
        category: state.category,
        seriesId: state.seriesId,
        sensitive: state.sensitive,
        contentWarning: state.contentWarning,
        coverImageId,
        coverImageAlt: state.coverImageAlt,
        writingPrompt: state.writingPrompt,
        htmlMode,
        htmlSource,
        timestamp: Date.now(),
      };
      localStorage.setItem(recoveryKey(entryId), JSON.stringify(data));
      // A new page that has become a draft keeps its backup under the draft.
      if (entryId && !editId) removeRecovery(null);
    } catch {
      // localStorage full or unavailable — ignore
    }
  }, [state, htmlMode, htmlSource, editor, savedEntryId, coverImageId, pageHasSubstance, editId]);

  // Called after a successful save, publish or delete: the backup of this
  // entry (and, for a page that started new, of the new page) goes.
  const clearLocalRecovery = useCallback(() => {
    if (localSaveRef.current) { clearTimeout(localSaveRef.current); localSaveRef.current = null; }
    const entryId = draftInfoRef.current.savedEntryId ?? createdHereRef.current;
    if (entryId) removeRecovery(entryId);
    if (!editId) removeRecovery(null);
  }, [editId]);

  // The 2s timer writes the latest form, not the one from when it was set
  // (a title's last letter used to be missing from the backup).
  const writeLocalRecoveryRef = useRef(writeLocalRecovery);
  useEffect(() => {
    writeLocalRecoveryRef.current = writeLocalRecovery;
  }, [writeLocalRecovery]);

  const scheduleLocalSave = useCallback(() => {
    if (localSaveRef.current) clearTimeout(localSaveRef.current);
    localSaveRef.current = setTimeout(() => { writeLocalRecoveryRef.current(); }, 2000);
  }, []);

  // ── Autosave: mark unsaved + schedule ──────────────────────────────────────

  const markUnsaved = useCallback(() => {
    hasUnsavedChanges.current = true; editRevisionRef.current += 1;
    setDirty(true);
    scheduleLocalSave();
  }, [scheduleLocalSave]);

  // On a published post the box only acts when the post is saved, so ticking
  // it counts as a change: "Unsaved changes" shows and ⌘S saves it.
  const newsletterBoxChanged = (checked: boolean) => {
    setSendNewsletter(checked);
    if (!isDraft && savedEntryId) {
      hasUnsavedChanges.current = true;
      setDirty(true);
    }
  };

  // clearAutosaveTimers helper
  const clearAutosaveTimers = useCallback(() => {
    if (autosaveDebounceRef.current) { clearTimeout(autosaveDebounceRef.current); autosaveDebounceRef.current = null; }
    if (autosaveMaxRef.current) { clearTimeout(autosaveMaxRef.current); autosaveMaxRef.current = null; }
  }, []);

  // performAutosave — saves to server using existing draft API
  const performAutosave = useCallback(async () => {
    if (!hasUnsavedChanges.current || autosaveDisabled.current || autosavingRef.current || !editor) return;
    if (closedRef.current) return;
    // Don't race with manual save/publish
    if (isPublishing) return;
    // Published entries are only saved when the writer presses Save. Autosaving
    // them made half-finished edits live, sent a fediverse Update to every
    // follower on each pause, and filled version history with fragments. The
    // local recovery copy still runs, and the leave-page warning stays on.
    if (savedEntryId && !isDraft) return;
    // A new page becomes a draft only once there's something on it. (An
    // existing draft is still saved when emptied: the writer may be clearing it.)
    if (!savedEntryId && !createdHereRef.current && !pageHasSubstance()) {
      hasUnsavedChanges.current = false;
      if (mountedRef.current) setDirty(false);
      clearAutosaveTimers();
      return;
    }

    const revisionAtStart = editRevisionRef.current;
    autosavingRef.current = true;
    setSaveStatus("saving");
    try {
      const payload: Record<string, unknown> = {
        title: state.title || null,
        body_html: htmlMode ? htmlSource : (editor.getHTML()),
        body_raw: htmlMode ? null : (editor.getJSON()),
        mood: state.mood || null,
        mood_key: state.mood ? state.moodKey : null,
        location: state.location.trim() || null,
        user_icon_id: state.userpicId ?? "",
        music: state.music || null,
        music_metadata: currentMusicMetadata,
        privacy: state.privacy,
        custom_filter_id: state.privacy === "custom" ? state.customFilterId : null,
        tags: state.tags ? state.tags.split(",").map((t) => t.trim()).filter(Boolean) : [],
        excerpt: state.excerpt || null,
        cover_image_id: coverImageId || null,
        cover_image_alt: coverImageId ? (state.coverImageAlt.trim() || null) : null,
        category: state.category || null,
        series_id: state.seriesId || null,
        sensitive: state.sensitive,
        content_warning: state.sensitive ? (state.contentWarning || null) : null,
        ...datePayload(state.publishedAt, loadedPublishedAt, isDraft, wasScheduled),
        ...(sourceStickyRef.current ? { source_sticky_id: sourceStickyRef.current } : {}),
        ...(gazetteStoryRef.current ? { gazette_story_id: gazetteStoryRef.current } : {}),
        circle_id: state.circleId,
        circle_prompt_id: state.circleId ? state.circlePromptId : null,
        writing_prompt: state.writingPrompt ?? "",
      };

      const existingId = savedEntryId ?? createdHereRef.current;
      if (existingId) {
        // Update existing entry
        const res = await fetch(`/api/entries/${existingId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error("autosave_failed");
      } else {
        // Create new draft
        const res = await fetch("/api/entries", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...payload, status: "draft" }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          if ((err as { error?: string }).error === "draft_limit_reached") {
            autosaveDisabled.current = true;
            const limit = (err as { limit?: unknown }).limit;
            setDraftLimit(typeof limit === "number" ? limit : DEFAULT_DRAFT_LIMIT);
            setSaveStatus("draft_limit");
            // Keep what's written in this browser until there's room.
            writeLocalRecoveryRef.current();
            return;
          }
          throw new Error("autosave_failed");
        }
        const data = await res.json();
        if (data.data?.id) {
          setSavedEntryId(data.data.id);
          setEntryAuthor(data.data.author?.username ?? null);
          setIsDraft(true);
          createdHereRef.current = data.data.id;
          draftsCreatedHere.add(data.data.id);
          // Not after the writer has left: that would rewrite the URL of the
          // page they went to.
          if (mountedRef.current) window.history.replaceState(null, "", `/editor?edit=${data.data.id}`);
        }
      }

      // Success. If the writer typed while this request was in flight, those
      // edits aren't saved yet: keep them marked unsaved and save again soon.
      // (This used to clear the flag and cancel the timer the new keystrokes
      // had scheduled, so the last sentence typed during a save was lost.)
      if (editRevisionRef.current === revisionAtStart) {
        hasUnsavedChanges.current = false;
        setDirty(false);
        clearAutosaveTimers();
      } else {
        clearAutosaveTimers();
        autosaveDebounceRef.current = setTimeout(() => { performAutosaveRef.current(); }, 1000);
      }
      autosaveFailedRef.current = false;
      const now = new Date();
      setLastSavedAt(now);
      setSaveStatus("saved");
      if (editRevisionRef.current === revisionAtStart) clearLocalRecovery();
      setTimeout(() => setSaveStatus((prev) => prev === "saved" ? "idle" : prev), 10000);
    } catch {
      autosaveFailedRef.current = true;
      setSaveStatus("error");
      // Retry in 15 seconds
      autosaveDebounceRef.current = setTimeout(() => { performAutosaveRef.current(); }, 15000);
    } finally {
      autosavingRef.current = false;
    }
  }, [editor, state, currentMusicMetadata, loadedPublishedAt, isDraft, wasScheduled, htmlMode, htmlSource, savedEntryId, coverImageId, isPublishing, clearAutosaveTimers, clearLocalRecovery, pageHasSubstance]);

  // Timers call the latest performAutosave through this ref. They used to call
  // the one from the render that scheduled them, which saw the form as it was
  // *before* that change, so the last edit before a pause (a title's final
  // letter, a media player that had just been looked up) wasn't autosaved.
  const performAutosaveRef = useRef(performAutosave);
  useEffect(() => {
    performAutosaveRef.current = performAutosave;
  }, [performAutosave]);

  const scheduleAutosave = useCallback(() => {
    if (autosaveDisabled.current) return;
    // Debounce: reset on every change, fires after 5s of inactivity
    if (autosaveDebounceRef.current) clearTimeout(autosaveDebounceRef.current);
    autosaveDebounceRef.current = setTimeout(() => { performAutosaveRef.current(); }, 5000);
    // Max interval: fire within 30s of first unsaved change regardless
    if (!autosaveMaxRef.current) {
      autosaveMaxRef.current = setTimeout(() => { performAutosaveRef.current(); }, 30000);
    }
  }, []);

  // Track cover image and HTML source changes for autosave
  const prevCoverRef = useRef(coverImageId);
  useEffect(() => {
    if (prevCoverRef.current !== coverImageId) {
      prevCoverRef.current = coverImageId;
      markUnsaved();
      scheduleAutosave();
    }
  }, [coverImageId, markUnsaved, scheduleAutosave]);

  // ── Cmd/Ctrl+S keyboard shortcut ──────────────────────────────────────────
  // Drafts: save now. Published entries: save the edits in place and stay in
  // the editor. (It used to do nothing at all on a published entry, because
  // autosave deliberately skips those.)
  const saveShortcutRef = useRef<() => void>(() => {});
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "s" && (e.metaKey || e.ctrlKey) && !e.shiftKey) {
        e.preventDefault();
        saveShortcutRef.current();
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  // ── beforeunload guard ─────────────────────────────────────────────────────
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (!hasUnsavedChanges.current || closedRef.current) return;
      // A new page with nothing on it has nothing to lose.
      const { pageHasSubstance: hasSubstance } = draftInfoRef.current;
      if (!currentEntryId() && !hasSubstance()) return;
      // Keep a copy in this browser in case they leave anyway.
      writeLocalRecoveryRef.current();
      e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, []);

  // ── Leaving a published entry with unsaved edits, by an in-app link ───────
  // beforeunload only covers reloads and closing the tab. Links inside the app
  // navigate without it, so ask here. (Drafts don't need asking: they're
  // saved as the editor closes, below.) Capture phase, so it runs before
  // Next's own link handling.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (!hasUnsavedChanges.current || closedRef.current) return;
      const { isDraft: draft, savedEntryId: id } = draftInfoRef.current;
      if (!id || draft) return;
      const target = e.target as Element | null;
      if (!target || target.closest(".ProseMirror")) return;
      const link = target.closest("a[href]") as HTMLAnchorElement | null;
      if (!link || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
      let url: URL;
      try { url = new URL(link.href, window.location.href); } catch { return; }
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      if (!window.confirm("Leave without saving your changes?")) {
        e.preventDefault();
        e.stopPropagation();
      } else {
        // Leaving on purpose: keep a copy in this browser, then don't ask again.
        writeLocalRecoveryRef.current();
        hasUnsavedChanges.current = false;
      }
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  // ── localStorage recovery check on mount ───────────────────────────────────
  // A new page offers only the backup of an earlier unsaved new page, and not
  // when it opens already filled in (from a sticky, the Gazette, a share, a
  // circle or the welcome prompt), where restoring would replace that. An
  // existing entry checks its own backup once it has loaded (see the load
  // effect), against what the server has.
  useEffect(() => {
    if (editId) return;
    const prefilled = !!(fromStickyId || fromGazetteId || sharedUrl || sharedTitle || sharedText || fromCircleId || promptParam);
    if (prefilled) return;
    const data = readRecovery(null);
    if (data) setRecoveryData(data);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Autosave cleanup on unmount ────────────────────────────────────────────
  // Leaving the editor inside the app (a link, the back arrow) doesn't fire
  // beforeunload, and the pending timers die here, so the last few seconds of
  // writing used to be lost. Now: back the page up in this browser right
  // away, and save a draft (or a new page with something on it) now; the
  // request finishes after the editor has gone. Published entries are only
  // saved by Save, so for those the browser copy is all that's kept.
  useEffect(() => {
    return () => {
      if (autosaveDebounceRef.current) clearTimeout(autosaveDebounceRef.current);
      if (autosaveMaxRef.current) clearTimeout(autosaveMaxRef.current);
      autosaveDebounceRef.current = null;
      autosaveMaxRef.current = null;
      if (localSaveRef.current) clearTimeout(localSaveRef.current);
      localSaveRef.current = null;
      if (!hasUnsavedChanges.current || closedRef.current || !editorLoadedRef.current) return;
      writeLocalRecoveryRef.current();
      const { isDraft: draft, savedEntryId: id } = draftInfoRef.current;
      const published = !!(id ?? createdHereRef.current) && !draft;
      if (!published && !autosaveDisabled.current) void performAutosaveRef.current();
    };
  }, []);

  // Toggle settings panel + persist on desktop
  const toggleSettings = useCallback(() => {
    setShowSettings((prev) => {
      const next = !prev;
      if (typeof window !== "undefined" && window.innerWidth >= 768) {
        localStorage.setItem("inkwell-editor-panel", next ? "open" : "collapsed");
        // Persist to DB
        fetch("/api/me", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ settings: { editor_panel_open: next } }),
        }).catch(() => {});
      }
      return next;
    });
  }, []);

  // Track mobile layout (matches CSS breakpoint that switches the panel from a
  // side-panel to a bottom sheet)
  useEffect(() => {
    const check = () => setIsMobileLayout(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // Lock body scroll while the mobile bottom sheet is open
  useEffect(() => {
    if (!(showSettings && isMobileLayout)) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [showSettings, isMobileLayout]);

  // Close the mobile sheet on Escape
  useEffect(() => {
    if (!(showSettings && isMobileLayout)) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowSettings(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showSettings, isMobileLayout]);

  const musicEmbed = resolveMusicEmbed(state.music, musicMetadata);
  const listenedTrack = songFrom(state.music, musicMetadata);

  // Toggle between visual (Tiptap) and HTML source editing
  const toggleHtmlMode = useCallback(() => {
    if (!editor) return;
    if (!htmlMode) {
      // Switching TO HTML mode: grab current Tiptap HTML
      setHtmlSource(editor.getHTML());
      setHtmlMode(true);
    } else {
      // Switching FROM HTML mode: load HTML back into Tiptap
      // Warning: Tiptap will strip unsupported elements (marquee, style, etc.)
      const keep = window.confirm(
        "Switching to Visual mode may strip custom HTML elements like <marquee>, <style>, and CSS animations.\n\nSwitch anyway?"
      );
      if (!keep) return;
      editor.commands.setContent(htmlSource);
      setHasContent(!!editor.getText().trim());
      setWordCount(editor.storage.characterCount.words());
      setHtmlMode(false);
    }
  }, [editor, htmlMode, htmlSource]);

  // When the media field holds a link we don't recognise, ask the server
  // whether it's a PeerTube, Funkwhale, Castopod or Owncast link. Runs once per
  // link (the server caches too); the result is saved with the entry so readers
  // never trigger a lookup.
  useEffect(() => {
    const link = state.music.trim();
    if (!mightBeFediverseMedia(link)) {
      setMusicLookup(false);
      return;
    }
    if (musicMetadata?.source_url === link || lookedUpLinksRef.current.has(link)) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      setMusicLookup(true);
      try {
        const res = await fetch(`/api/media/resolve?url=${encodeURIComponent(link)}`);
        const json = await res.json().catch(() => ({}));
        if (cancelled) return;
        lookedUpLinksRef.current.add(link);
        if (res.ok && json.data) {
          setMusicMetadata(json.data as MusicMetadata);
          markUnsaved();
          scheduleAutosave();
        }
      } catch {
        // No player; the link is still saved as a plain link.
        if (!cancelled) lookedUpLinksRef.current.add(link);
      } finally {
        if (!cancelled) setMusicLookup(false);
      }
    }, 900);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [state.music, musicMetadata, markUnsaved, scheduleAutosave]);

  const buildPayload = useCallback(() => {
    const payload: Record<string, unknown> = {
      title: state.title || null,
      body_html: htmlMode ? htmlSource : (editor?.getHTML() ?? ""),
      body_raw: htmlMode ? null : (editor?.getJSON() ?? {}),
      mood: state.mood || null,
      mood_key: state.mood ? state.moodKey : null,
      location: state.location.trim() || null,
      user_icon_id: state.userpicId ?? "",
      music: state.music || null,
      music_metadata: currentMusicMetadata,
      privacy: state.privacy,
      custom_filter_id: state.privacy === "custom" ? state.customFilterId : null,
      tags: state.tags ? state.tags.split(",").map((t) => t.trim()).filter(Boolean) : [],
      excerpt: state.excerpt || null,
      cover_image_id: coverImageId || null,
      cover_image_alt: coverImageId ? (state.coverImageAlt.trim() || null) : null,
      category: state.category || null,
      series_id: state.seriesId || null,
      sensitive: state.sensitive,
      content_warning: state.sensitive ? (state.contentWarning || null) : null,
      ...datePayload(state.publishedAt, loadedPublishedAt, isDraft, wasScheduled),
      ...(sourceStickyRef.current ? { source_sticky_id: sourceStickyRef.current } : {}),
      ...(gazetteStoryRef.current ? { gazette_story_id: gazetteStoryRef.current } : {}),
      circle_id: state.circleId,
      circle_prompt_id: state.circleId ? state.circlePromptId : null,
      writing_prompt: state.writingPrompt ?? "",
    };
    // Newsletter fields — only include when sending
    if (sendNewsletter && state.privacy === "public" && newsletterEnabled && !alreadySent && !alreadyQueued) {
      payload.send_newsletter = true;
      payload.newsletter_subject = newsletterSubject || state.title || "New entry";
      if (isPlus && scheduleSend && scheduledAt) {
        payload.newsletter_scheduled_at = scheduledAt;
      }
    }
    // Cross-post fields — only include when accounts are selected
    if (crosspostTo.size > 0 && state.privacy === "public") {
      payload.crosspost_to = Array.from(crosspostTo);
    }
    if (state.circleId && circleAsPrompt && !state.circlePromptId) {
      payload.circle_as_prompt = true;
    }
    return payload;
  }, [circleAsPrompt, state, currentMusicMetadata, loadedPublishedAt, isDraft, wasScheduled, htmlMode, htmlSource, editor, coverImageId, sendNewsletter, newsletterEnabled, alreadySent, alreadyQueued, newsletterSubject, isPlus, scheduleSend, scheduledAt, crosspostTo]);

  // Save as draft (no redirect)
  // Resolves once no autosave is in flight, with the entry id to save to
  // (including a draft that autosave created while we waited).
  const waitForAutosave = useCallback(async (): Promise<string | null> => {
    for (let i = 0; i < 100 && autosavingRef.current; i++) {
      await new Promise((r) => setTimeout(r, 100));
    }
    return savedEntryId ?? createdHereRef.current;
  }, [savedEntryId]);

  const handleSaveDraft = useCallback(async () => {
    if (!editor) return;
    setSaveStatus("saving");
    const entryId = await waitForAutosave();
    try {
      const payload = { ...buildPayload(), status: "draft" };

      if (entryId) {
        // Update existing draft
        const res = await fetch(`/api/entries/${entryId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error("Save failed");
      } else {
        // Create new draft
        const res = await fetch("/api/entries", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          const code = (err as { error?: string }).error;
          if (code === "draft_limit_reached") {
            const limit = (err as { limit?: unknown }).limit;
            setDraftLimit(typeof limit === "number" ? limit : DEFAULT_DRAFT_LIMIT);
            setSaveStatus("draft_limit");
            writeLocalRecoveryRef.current();
            return;
          }
          throw new Error("Save failed");
        }
        const data = await res.json();
        if (data.data?.id) {
          setSavedEntryId(data.data.id);
          setEntryAuthor(data.data.author?.username ?? null);
          // Update URL so subsequent saves are PATCHes
          createdHereRef.current = data.data.id;
          draftsCreatedHere.add(data.data.id);
          window.history.replaceState(null, "", `/editor?edit=${data.data.id}`);
        }
      }
      // Autosave integration: mark as saved, clear timers
      hasUnsavedChanges.current = false;
      setDirty(false);
      clearAutosaveTimers();
      clearLocalRecovery();
      const now = new Date();
      setLastSavedAt(now);
      setSaveStatus("saved");
      setTimeout(() => setSaveStatus((prev) => prev === "saved" ? "idle" : prev), 10000);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (msg && msg !== "Save failed") alert(msg);
      setSaveStatus("error");
      setTimeout(() => setSaveStatus("idle"), 3000);
    }
  }, [waitForAutosave, editor, buildPayload, clearAutosaveTimers, clearLocalRecovery]);

  // Publish (or save changes to published entry)
  const handlePublish = useCallback(async () => {
    if (!editor || isPublishing) return;
    // A future date on a draft schedules it; a published entry can't move there.
    const scheduling = isDraft && isFutureDate(state.publishedAt);
    if (!isDraft && isFutureDate(state.publishedAt)) {
      alert("A published entry can't be dated in the future. Pick today or an earlier date in Entry Settings.");
      return;
    }
    setIsPublishing(true);
    // If the first autosave is still creating the draft, wait for it and use
    // that draft. Publishing straight away sent a second "create" request,
    // which failed as a duplicate or made two entries.
    const targetEntryId = await waitForAutosave();
    try {
      let data;

      if (scheduling) {
        // Saved as a draft that publishes itself. The newsletter and cross-post
        // choices are kept with it and applied when it goes live.
        const { send_newsletter, newsletter_subject, newsletter_scheduled_at, crosspost_to, circle_as_prompt, ...rest } = buildPayload();
        const res = await fetch(targetEntryId ? `/api/entries/${targetEntryId}` : "/api/entries", {
          method: targetEntryId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...rest,
            status: "draft",
            scheduled_at: new Date(state.publishedAt).toISOString(),
            scheduled_options: { send_newsletter, newsletter_subject, newsletter_scheduled_at, crosspost_to, circle_as_prompt },
          }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(apiErrorMessage(err, "Scheduling failed"));
        }
        data = await res.json();
      } else if (targetEntryId && isDraft) {
        // Publishing a draft: POST /api/entries/:id/publish
        const res = await fetch(`/api/entries/${targetEntryId}/publish`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(buildPayload()),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(apiErrorMessage(err, "Publish failed"));
        }
        data = await res.json();
      } else if (targetEntryId) {
        // Updating a published entry: PATCH /api/entries/:id
        const res = await fetch(`/api/entries/${targetEntryId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(buildPayload()),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(apiErrorMessage(err, "Save failed"));
        }
        data = await res.json();
        const problem = newsletterProblem(data?.newsletter);
        if (problem) alert(problem);
      } else {
        // New entry, publish directly: POST /api/entries (no status = defaults to published)
        const res = await fetch("/api/entries", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(buildPayload()),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(apiErrorMessage(err, "Publish failed"));
        }
        data = await res.json();
      }

      const entry = data.data;
      const entryId = entry.id;

      // Create or update entry poll after publish
      if (pollEnabled && isPlus && pollQuestion.trim() && pollOptions.filter(o => o.trim()).length >= 2) {
        const validOptions = pollOptions.filter(o => o.trim());
        if (!existingPollId) {
          // Create new poll
          try {
            await fetch(`/api/entries/${entryId}/poll`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                question: pollQuestion,
                options: validOptions,
                closes_at: pollClosesAt || null,
              }),
            });
          } catch {
            // Poll creation failed but entry was saved — don't block navigation
          }
        } else if (!pollLocked) {
          // Update existing poll (only if no votes yet)
          try {
            await fetch(`/api/polls/${existingPollId}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                question: pollQuestion,
                options: validOptions,
                closes_at: pollClosesAt || null,
              }),
            });
          } catch {
            // Poll update failed — don't block navigation
          }
        }
      }

      // Clear autosave state before navigation. Nothing more is saved from
      // this page: an autosave as the editor closes would PATCH the entry
      // that was just published.
      hasUnsavedChanges.current = false;
      closedRef.current = true;
      clearAutosaveTimers();
      clearLocalRecovery();

      // An answer goes back to its thread, where it now appears. A newly
      // published entry opens with ?published=1 (the page says so).
      const threadSlug = myCircles?.find((c) => c.id === state.circleId)?.slug;
      const author = entry.author?.username ?? entryAuthor ?? myUsername;
      const slug = entry.slug ?? entrySlug;
      const justPublished = isDraft && entry.status === "published";
      router.push(
        scheduling
          ? "/drafts?scheduled=1"
          : state.circlePromptId && threadSlug && entry.status === "published"
            ? `/circles/${threadSlug}/t/${state.circlePromptId}?answered=${entry.id}`
            : author && slug
              ? `/${author}/${slug}${justPublished ? "?published=1" : ""}`
              // Without both there's no entry page to go to (the old "/me/…" fallback 404'd).
              : entry.status === "draft" ? "/drafts" : author ? `/${author}` : "/feed"
      );
    } catch (err) {
      const verb = isDraft && isFutureDate(state.publishedAt) ? "schedule" : isDraft ? "publish" : "save";
      alert(`Could not ${verb}: ${err instanceof Error ? err.message : "Unknown error"}`);
    } finally {
      setIsPublishing(false);
    }
  }, [myCircles, state.circleId, state.circlePromptId, editor, isPublishing, isDraft, state.publishedAt, waitForAutosave, buildPayload, router, entryAuthor, entrySlug, myUsername, pollEnabled, isPlus, pollQuestion, pollOptions, pollClosesAt, existingPollId, pollLocked, clearAutosaveTimers, clearLocalRecovery]);

  // What to tell the writer when the newsletter box on a saved post couldn't act.
  function newsletterProblem(result: unknown): string | null {
    if (result === "no_subscribers") return "Saved, but your newsletter has no confirmed subscribers yet, so nothing was emailed.";
    if (result === "send_limit") return "Saved, but you've used this month's newsletter sends, so this post wasn't emailed.";
    return null;
  }

  // Save a published entry's edits without leaving the editor (⌘S). Cross-posts
  // only happen on the button; a ticked newsletter box is acted on either way.
  const savingInPlaceRef = useRef(false);
  const saveInPlace = useCallback(async () => {
    if (!editor || isPublishing || !savedEntryId || isDraft || savingInPlaceRef.current) return;
    if (isFutureDate(state.publishedAt)) {
      alert("A published entry can't be dated in the future. Pick today or an earlier date in Entry Settings.");
      return;
    }
    const revisionAtStart = editRevisionRef.current;
    savingInPlaceRef.current = true;
    setSaveStatus("saving");
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { crosspost_to, ...payload } = buildPayload();
      const res = await fetch(`/api/entries/${savedEntryId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(apiErrorMessage(err, "Save failed"));
      }
      const saved = await res.json().catch(() => null);
      if (saved?.newsletter) {
        setSendNewsletter(false);
        setAlreadyQueued(!!saved.data?.newsletter_queued_at);
        setAlreadySent(!!saved.data?.newsletter_sent_at || !!saved.data?.newsletter_send_id);
        const problem = newsletterProblem(saved.newsletter);
        if (problem) alert(problem);
      }
      setLoadedPublishedAt(state.publishedAt);
      if (editRevisionRef.current === revisionAtStart) {
        hasUnsavedChanges.current = false;
        setDirty(false);
        clearLocalRecovery();
      }
      setLastSavedAt(new Date());
      setSaveStatus("saved");
      setTimeout(() => setSaveStatus((prev) => prev === "saved" ? "idle" : prev), 10000);
    } catch (err) {
      setSaveStatus("error");
      alert(`Could not save: ${err instanceof Error ? err.message : "Unknown error"}`);
    } finally {
      savingInPlaceRef.current = false;
    }
  }, [editor, isPublishing, savedEntryId, isDraft, state.publishedAt, buildPayload, clearLocalRecovery]);

  // Nothing is saved until the entry has loaded (while it loads, or when it
  // couldn't be loaded, the form is empty but still tied to the real entry),
  // and only when there's something new to save.
  saveShortcutRef.current = () => {
    if (!editorLoadedRef.current || loading || loadError || isPublishing) return;
    if (!hasUnsavedChanges.current) {
      if (savedEntryId) {
        setLastSavedAt((d) => d ?? new Date());
        setSaveStatus("saved");
      }
      return;
    }
    // Drafts go through autosave, which knows about saves already in flight
    // and about typing that happens during one.
    if (isDraft) void performAutosaveRef.current();
    else void saveInPlace();
  };

  // ── Back, preview, delete ──────────────────────────────────────────────
  const backAuthor = entryAuthor ?? myUsername;
  const back =
    savedEntryId && !isDraft && backAuthor && entrySlug
      ? { href: `/${backAuthor}/${entrySlug}`, label: "Back to the entry", useHistory: false }
      : savedEntryId && isDraft
        ? { href: "/drafts", label: "Back to your drafts", useHistory: false }
        : { href: "/feed", label: canGoBack ? "Go back" : "Back to Feed", useHistory: canGoBack };

  const leaveNewPage = useCallback(() => {
    if (canGoBack) router.back();
    else router.push("/feed");
  }, [canGoBack, router]);

  // "Delete draft" / "Delete entry" / "Discard" (a page not saved yet).
  const deleteKind: "draft" | "entry" | "discard" = !savedEntryId ? "discard" : isDraft ? "draft" : "entry";
  const deleteLabel = deleteKind === "discard" ? "Discard" : deleteKind === "draft" ? "Delete draft" : "Delete entry";
  const deleteCopy =
    deleteKind === "discard"
      ? { title: "Discard this page?", body: "What you've written here won't be saved. This can't be undone.", confirm: "Discard", busy: "Discarding…" }
      : deleteKind === "draft"
        ? {
            title: wasScheduled ? "Delete this scheduled draft?" : "Delete this draft?",
            body: wasScheduled ? "It won't be published. This can't be undone." : "This can't be undone.",
            confirm: "Delete draft",
            busy: "Deleting…",
          }
        : {
            title: "Delete this entry?",
            body: "It's removed from your journal and from the fediverse. This can't be undone.",
            confirm: "Delete entry",
            busy: "Deleting…",
          };

  const requestDelete = useCallback(() => {
    setDeleteError(null);
    // A new page with nothing on it: nothing to ask about, just leave.
    if (!savedEntryId && !createdHereRef.current && !autosavingRef.current && !pageHasSubstance()) {
      closedRef.current = true;
      hasUnsavedChanges.current = false;
      clearAutosaveTimers();
      removeRecovery(null);
      leaveNewPage();
      return;
    }
    setDeleteOpen(true);
  }, [savedEntryId, pageHasSubstance, clearAutosaveTimers, leaveNewPage]);

  const confirmDelete = useCallback(async () => {
    if (deleteBusy) return;
    const kind = deleteKind;
    setDeleteBusy(true);
    setDeleteError(null);
    // Nothing saves while it's being deleted; a save already on its way is
    // waited for (it may be the one creating the draft).
    clearAutosaveTimers();
    if (localSaveRef.current) { clearTimeout(localSaveRef.current); localSaveRef.current = null; }
    const autosaveWasDisabled = autosaveDisabled.current;
    autosaveDisabled.current = true;
    const id = await waitForAutosave();
    try {
      if (id) {
        const res = await fetch(`/api/entries/${id}`, { method: "DELETE" });
        // 404: already gone, which is what was asked for.
        if (!res.ok && res.status !== 404) {
          const err = await res.json().catch(() => ({}));
          throw new Error(apiErrorMessage(err, "Inkwell couldn't delete it just now."));
        }
      }
      closedRef.current = true;
      hasUnsavedChanges.current = false;
      setDirty(false);
      if (id) removeRecovery(id);
      if (!editId) removeRecovery(null);
      window.dispatchEvent(new Event("inkwell-nav-refresh"));
      setDeleteOpen(false);
      if (kind === "discard") {
        leaveNewPage();
      } else if (kind === "entry") {
        const username = entryAuthor ?? myUsername;
        router.push(username ? `/${username}` : "/feed");
      } else {
        router.push("/drafts");
      }
    } catch (err) {
      autosaveDisabled.current = autosaveWasDisabled;
      if (hasUnsavedChanges.current) scheduleAutosave();
      const msg = err instanceof Error && err.message ? err.message : "Inkwell couldn't delete it just now.";
      setDeleteError(`${msg} Nothing was deleted; try again in a moment.`);
    } finally {
      setDeleteBusy(false);
    }
  }, [deleteBusy, deleteKind, clearAutosaveTimers, waitForAutosave, editId, leaveNewPage, entryAuthor, myUsername, router, scheduleAutosave]);

  const closeDeleteDialog = useCallback(() => {
    if (!deleteBusy) setDeleteOpen(false);
  }, [deleteBusy]);

  // "Preview as readers see it" (a saved draft) / "View the published entry".
  const previewLabel =
    savedEntryId && isDraft ? "Preview as readers see it"
    : savedEntryId && !isDraft && backAuthor && entrySlug ? "View the published entry"
    : null;
  const openPreview = useCallback(async () => {
    if (!savedEntryId) return;
    if (!isDraft) {
      if (backAuthor && entrySlug) window.open(`/${backAuthor}/${entrySlug}`, "_blank", "noopener");
      return;
    }
    const url = `/preview/${savedEntryId}`;
    if (!hasUnsavedChanges.current && !autosavingRef.current) {
      window.open(url, "_blank", "noopener");
      return;
    }
    // Save first so the preview shows what's on the page. The tab is opened
    // now, while this is still a click (pop-up blockers), and filled in after.
    const win = window.open("", "_blank");
    clearAutosaveTimers();
    await waitForAutosave();
    if (hasUnsavedChanges.current) await performAutosaveRef.current();
    await waitForAutosave();
    if (autosaveFailedRef.current) {
      win?.close();
      alert("Your latest changes couldn't be saved just now, so a preview would show an older version. Try again in a moment.");
      return;
    }
    if (win) {
      win.opener = null;
      win.location.href = url;
    } else {
      window.open(url, "_blank", "noopener");
    }
  }, [savedEntryId, isDraft, backAuthor, entrySlug, clearAutosaveTimers, waitForAutosave]);

  // Gallery: edit the one the cursor is on, or the entry's only gallery, or start one.
  // A drawing made on the sheet goes in as a picture, where the cursor was.
  const openSketch = useCallback(() => {
    setSketchOpen(true);
    trackFeature("drawings");
  }, []);

  const saveSketch = useCallback(async (dataUri: string): Promise<SketchSaveResult> => {
    if (!editor) return { ok: false, message: "The page isn't ready yet." };
    const result = await uploadImageDataUri(dataUri);
    if (!result.ok) {
      if (result.storageFull) setStorageExceeded(true);
      return { ok: false, message: result.message };
    }
    const src = `${window.location.origin}${result.url}`;
    const at = pictureInsertPoint(editor.state);
    if (at === null) editor.chain().focus().insertPicture({ src }).run();
    else editor.chain().focus().insertContentAt(at, { type: "image", attrs: { src, alt: null } }).run();
    return { ok: true };
  }, [editor]);

  const openGalleryEditor = useCallback(() => {
    if (editor) {
      const { from } = editor.state.selection;
      const node = editor.state.doc.nodeAt(from);
      if (node?.type.name === "photoGallery") {
        setEditingGalleryAttrs(node.attrs as PhotoGalleryAttrs);
        setGalleryEditorOpen(true);
        return;
      }
    }
    let hasGallery = false;
    editor?.state.doc.descendants((n) => {
      if (n.type.name === "photoGallery") hasGallery = true;
      return !hasGallery;
    });
    if (hasGallery) {
      editor?.state.doc.descendants((n, pos) => {
        if (n.type.name === "photoGallery") {
          editor.commands.setNodeSelection(pos);
          setEditingGalleryAttrs(n.attrs as PhotoGalleryAttrs);
          setGalleryEditorOpen(true);
          return false;
        }
        return true;
      });
    } else {
      setGalleryEditorOpen(true);
    }
  }, [editor]);

  const slashItems = slash ? filterSlashItems(slash.query) : [];
  const pickSlash = (item: SlashItem) => {
    if (!editor || !slash) return;
    runSlashItem(editor, item, slash, {
      image: () => floatingImageRef.current?.click(),
      gallery: openGalleryEditor,
      drawing: openSketch,
      linkPreview: () => setLinkEmbedOpen(true),
      circle: () => setCirclePickerOpen(true),
      prompt: openWritingPrompt,
    });
    setSlash(null);
  };

  // Keys go to an open menu before the editor acts on them.
  menuKeyRef.current = (e) => {
    if (slash && slashItems.length > 0) {
      const n = slashItems.length;
      if (e.key === "ArrowDown") { setSlashIndex((i) => (i + 1) % n); return true; }
      if (e.key === "ArrowUp") { setSlashIndex((i) => (i - 1 + n) % n); return true; }
      if (e.key === "Enter" || e.key === "Tab") { pickSlash(slashItems[Math.min(slashIndex, n - 1)]); return true; }
    }
    if (mentionQuery !== null && mentionUsers.length > 0) {
      if (e.key === "ArrowDown") { setMentionIndex((i) => Math.min(i + 1, mentionUsers.length - 1)); return true; }
      if (e.key === "ArrowUp") { setMentionIndex((i) => Math.max(i - 1, 0)); return true; }
      if (e.key === "Enter" || e.key === "Tab") { insertMentionRef.current(); return true; }
      if (e.key === "Escape") { setMentionQuery(null); setMentionUsers([]); return true; }
    }
    return false;
  };
  openLinkRef.current = () => {
    if (editor && !htmlMode) setLinkOpen(true);
  };

  // ── "Ready to publish?" ────────────────────────────────────────────────
  const [reviewOpen, setReviewOpen] = useState(false);
  const publishBtnRef = useRef<HTMLButtonElement>(null);
  const reviewLines = (): PublishReviewLine[] => {
    const lines: PublishReviewLine[] = [];
    const circleName = myCircles?.find((c) => c.id === state.circleId)?.name ?? "the circle";
    const filterName = filters.find((f) => f.id === state.customFilterId)?.name;
    const who: Record<Privacy, PublishReviewLine> = {
      public: { icon: "🌍", text: <><strong>Public.</strong> Anyone can read it, here and on the fediverse.</> },
      friends_only: { icon: "👥", text: <><strong>Pen pals only.</strong></> },
      private: { icon: "🔒", text: <><strong>Private.</strong> Only you can read it.</> },
      custom: { icon: "👥", text: <><strong>Only {filterName ? <>&ldquo;{filterName}&rdquo;</> : "your chosen filter"}.</strong></> },
      paid: { icon: "🔒", text: <><strong>Paid subscribers only.</strong></> },
      circle: { icon: "◎", text: <><strong>Members of {circleName} only.</strong></> },
    };
    lines.push(who[state.privacy]);
    if (state.privacy === "custom" && !state.customFilterId) {
      lines.push({ icon: "!", text: "No filter chosen yet, so only you will see it.", tone: "warn" });
    }
    if (state.circleId) {
      lines.push({
        icon: "◎",
        text: state.circlePromptId
          ? <>Posted as an answer in <strong>{circleName}</strong>.</>
          : <>Starts a thread in <strong>{circleName}</strong>{circleAsPrompt ? ", pinned as its prompt" : ""}.</>,
      });
    }
    if (newsletterEnabled && state.privacy === "public" && !alreadySent && !alreadyQueued) {
      lines.push(!sendNewsletter
        ? { icon: "✉", text: "Not emailed to your newsletter subscribers.", tone: "muted" }
        : newsletterMode !== "each"
          ? { icon: "✉", text: <>Added to your next <strong>newsletter digest</strong>.</> }
          : { icon: "✉", text: <>Emailed to <strong>{subscriberCount} {subscriberCount === 1 ? "subscriber" : "subscribers"}</strong>{isPlus && scheduleSend && scheduledAt ? " at the time you set" : ""}.</> });
    }
    if (state.privacy === "public") {
      for (const account of fediverseAccounts.filter((a) => crosspostTo.has(a.id))) {
        lines.push({ icon: "↗", text: <>Also posted to <strong>@{account.remote_acct}</strong>.</> });
      }
    }
    if (isSkyPrompt(state.writingPrompt)) {
      lines.push({
        icon: "✎",
        text: <>Kept with what you&rsquo;ve written about your birth chart, a list only you see. The prompt card isn&rsquo;t part of the entry.</>,
        tone: "muted",
      });
    }
    const fromPrompt = promptById(state.writingPrompt);
    if (fromPrompt) {
      lines.push({
        icon: "✎",
        text: state.privacy === "public"
          ? <>Listed with other entries written from {fromPrompt.id === weeklyPrompt().id ? "this week\u2019s prompt" : "the prompt"}, <strong>&ldquo;{fromPrompt.title}&rdquo;</strong>.</>
          : <>Marked as written from the prompt <strong>&ldquo;{fromPrompt.title}&rdquo;</strong>.</>,
        tone: "muted",
      });
    }
    if (coverImageId && !state.coverImageAlt.trim()) {
      lines.push({ icon: "▢", text: "The cover picture has no alt text.", tone: "muted" });
    }
    if (state.sensitive) {
      lines.push({ icon: "⚠", text: state.contentWarning ? <>Behind a content warning: &ldquo;{state.contentWarning}&rdquo;.</> : "Behind a content warning." });
    }
    if (state.publishedAt && !isFutureDate(state.publishedAt)) {
      lines.push({ icon: "📅", text: <>Dated {new Date(state.publishedAt).toLocaleDateString([], { weekday: "long", month: "long", day: "numeric", year: "numeric" })}.</> });
    }
    if (pollEnabled && isPlus && pollQuestion.trim()) {
      lines.push({ icon: "▥", text: <>With the poll &ldquo;{pollQuestion.trim()}&rdquo;.</> });
    }
    return lines;
  };
  const scheduledLabel = isDraft && isFutureDate(state.publishedAt)
    ? new Date(state.publishedAt).toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })
    : null;

  if (loadError) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4" style={{ background: "var(--background)", color: "var(--foreground)" }}>
        <div className="max-w-sm text-center">
          <p className="text-base mb-4">{loadError}</p>
          <div className="flex gap-3 justify-center">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-full px-5 py-2 text-sm font-medium"
              style={{ background: "var(--accent)", color: "#fff" }}
            >
              Try again
            </button>
            <NextLink
              href="/drafts"
              className="rounded-full px-5 py-2 text-sm font-medium border"
              style={{ borderColor: "var(--border)", color: "var(--muted)" }}
            >
              Back to drafts
            </NextLink>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--background)", color: "var(--muted)" }}>
        <span className="text-sm">Loading entry...</span>
      </div>
    );
  }

  // On a phone the mood/music/location strip is one tap-to-open link until
  // something's in it; open, it took three rows before the first line of writing.
  const metaCollapsed = isMobileLayout && !metaOpen && !state.mood && !state.music && !state.location && !focusMode;

  // The page's date line shows the entry's date when one is set, else today.
  const entryDate = state.publishedAt && (isDraft || !isFutureDate(state.publishedAt)) ? new Date(state.publishedAt) : new Date();
  const today = entryDate.toLocaleDateString("en-US", {
    weekday: "long", month: "long", day: "numeric", year: "numeric",
  });

  return (
    <div className={`editor-shell${typing ? " is-typing" : ""}`}>

      {/* ── Top bar — minimal, elegant ────────────────────────── */}
      <header className="editor-topbar">
        <div className="editor-topbar-inner">
          <div className="flex items-center gap-3 min-w-0">
            <NextLink
              href={back.href}
              className="editor-back-link"
              aria-label={back.label}
              title={back.label}
              onClick={(e) => {
                if (!back.useHistory || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                e.preventDefault();
                router.back();
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 12H5M12 5l-7 7 7 7"/>
              </svg>
            </NextLink>
            {isDraft && savedEntryId && (
              <span className="editor-draft-badge text-xs px-2 py-0.5 rounded-full" style={{ background: "var(--accent-light)", color: "var(--accent)" }}>
                {wasScheduled ? "scheduled" : "draft"}
              </span>
            )}
            <SaveStatus status={saveStatus} lastSavedAt={lastSavedAt} unsavedEdits={!isDraft && !!savedEntryId && dirty} draftsLink={isDraft && !!savedEntryId} />
          </div>
          <div className="flex items-center gap-2">
            {savedEntryId && (
              <button type="button" onClick={requestDelete}
                className="editor-delete-btn"
                title={deleteLabel}
                aria-label={deleteLabel}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6"/>
                </svg>
                <span className="hidden sm:inline">Delete</span>
              </button>
            )}
            {/* Settings panel toggle */}
            <button type="button" onClick={toggleSettings}
              className="editor-settings-toggle"
              title={showSettings ? "Hide entry settings" : "Open entry settings (privacy, tags, summary…)"}
              aria-pressed={showSettings}
              aria-label={showSettings ? "Hide entry settings" : "Open entry settings"}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="3"/>
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
              </svg>
              <span className="hidden sm:inline">Settings</span>
            </button>
            {!isDraft && savedEntryId && (
              <NextLink
                href={`/editor/history?entry=${savedEntryId}`}
                className="editor-history-link"
                title="Version history"
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"/>
                  <polyline points="12 6 12 12 16 14"/>
                </svg>
                <span className="hidden sm:inline">History</span>
              </NextLink>
            )}
            {isDraft && (
              <button type="button" onClick={handleSaveDraft}
                className="editor-save-draft-btn">
                Save draft
              </button>
            )}
            {isDraft && (
              <ScheduleButton
                value={state.publishedAt}
                isFuture={isFutureDate(state.publishedAt)}
                onChange={(v) => update({ publishedAt: v })}
              />
            )}
            <button type="button" ref={publishBtnRef}
              onClick={() => (isDraft ? setReviewOpen(true) : handlePublish())}
              disabled={isPublishing || !hasContent}
              aria-haspopup={isDraft ? "dialog" : undefined}
              aria-expanded={isDraft ? reviewOpen : undefined}
              className="editor-publish-btn">
              {isDraft && isFutureDate(state.publishedAt)
                ? (isPublishing ? "Scheduling…" : "Schedule")
                : isPublishing
                  ? (isDraft ? "Publishing…" : "Saving…")
                  : (isDraft ? "Publish" : "Save changes")}
            </button>
          </div>
        </div>
      </header>

      {/* ── Editor body with optional settings panel ───────── */}
      <div className="editor-body-wrapper">

        {/* Main writing area */}
        <main className="editor-main">

          {/* ── Recovery banner ─────────────────────── */}
          {recoveryData && (
            <RecoveryBanner
              onRestore={() => {
                const d = recoveryData;
                setState((s) => ({
                  // Recovery data doesn't include the date or circle, so keep the loaded ones.
                  publishedAt: s.publishedAt,
                  circleId: s.circleId,
                  circlePromptId: s.circlePromptId,
                  writingPrompt: d.writingPrompt !== undefined ? d.writingPrompt : s.writingPrompt,
                  title: d.title,
                  mood: d.mood,
                  moodKey: d.moodKey ?? null,
                  location: d.location ?? "",
                  userpicId: d.userpicId ?? null,
                  music: d.music,
                  privacy: d.privacy as Privacy,
                  customFilterId: d.customFilterId,
                  tags: d.tags,
                  excerpt: d.excerpt,
                  category: d.category,
                  seriesId: d.seriesId,
                  sensitive: d.sensitive,
                  contentWarning: d.contentWarning,
                  coverImageAlt: d.coverImageAlt ?? "",
                }));
                setCoverImageId(d.coverImageId);
                if (d.htmlMode) {
                  setHtmlMode(true);
                  setHtmlSource(d.htmlSource);
                } else if (d.bodyRaw && editor) {
                  editor.commands.setContent(d.bodyRaw);
                } else if (d.bodyHtml && editor) {
                  editor.commands.setContent(d.bodyHtml);
                }
                if (editor) {
                  setHasContent(!!editor.getText().trim());
                  setWordCount(editor.storage.characterCount.words());
                }
                // Restored text is unsaved text: it's kept backed up (under
                // this entry) until a save goes through.
                markUnsaved();
                scheduleAutosave();
                setRecoveryData(null);
              }}
              onDiscard={() => {
                setRecoveryData(null);
                clearLocalRecovery();
              }}
            />
          )}

          {/* Upgrade cards */}
          {saveStatus === "draft_limit" && !isPlus && <DraftLimitCard limit={draftLimit} />}
          {storageExceeded && <StorageLimitCard isPlus={isPlus} />}

          {/* ── Paper container ───────────────────────── */}
          <div className={`editor-paper${widePage ? " editor-paper-wide" : ""}`}>

            {/* Date line */}
            <div className={`editor-dateline${focusMode ? " hidden" : ""}`}>
              <span>{today}</span>
              {isDraft && !state.writingPrompt && firstPrompt === null && !state.circlePromptId && (
                <PromptInvite onOpen={openWritingPrompt} />
              )}
            </div>
            {isDraft && isNewAccount && !focusMode && (
              <p className="editor-private-note">
                Only you can see this until you press Publish. It&rsquo;s kept as a draft while you write.
              </p>
            )}
            {state.circleId && !focusMode && (
              <div className="editor-circle-note">
                ◎ Posting in{" "}
                <strong>{myCircles?.find((c) => c.id === state.circleId)?.name ?? "a circle"}</strong>
                {circleAsPrompt && !state.circlePromptId && <> · pinned as the circle&rsquo;s prompt</>}
                {state.privacy === "circle" && <> · members only</>}
              </div>
            )}
            {state.circleId && state.circlePromptId && !focusMode && (
              <div className="editor-answering">
                <div className="editor-answering-label">You&rsquo;re answering</div>
                <span className="editor-answering-title">{answering?.title || "a thread"}</span>
                {answering?.excerpt && <p className="editor-answering-excerpt">{answering.excerpt}</p>}
                <div className="editor-answering-actions">
                  {circleSlug && (
                    <a href={`/circles/${circleSlug}/t/${state.circlePromptId}`} target="_blank" rel="noopener">
                      Read the thread ↗
                    </a>
                  )}
                  <button type="button" onClick={() => update({ circlePromptId: null })}>
                    Post it as a new thread instead
                  </button>
                </div>
              </div>
            )}

            {firstPrompt !== null && !state.circlePromptId && !focusMode && (
              <div className="editor-answering editor-first-prompt">
                <div className="editor-answering-label">A place to start</div>
                <span className="editor-answering-title">{FIRST_ENTRY_PROMPTS[firstPrompt].title}</span>
                <p className="editor-answering-excerpt">{FIRST_ENTRY_PROMPTS[firstPrompt].prompt}</p>
                <div className="editor-answering-actions">
                  {!state.title.trim() && (
                    <button type="button" onClick={() => update({ title: FIRST_ENTRY_PROMPTS[firstPrompt].title })}>
                      Use this title
                    </button>
                  )}
                  <button type="button" onClick={() => setFirstPrompt((firstPrompt + 1) % FIRST_ENTRY_PROMPTS.length)}>
                    Another prompt
                  </button>
                  <button type="button" onClick={() => setFirstPrompt(null)}>
                    Hide
                  </button>
                </div>
              </div>
            )}

            {state.writingPrompt && promptById(state.writingPrompt) && !state.circlePromptId && !focusMode && (
              <PromptCard
                promptId={state.writingPrompt}
                onChange={(id) => setWritingPrompt(id)}
                onClose={() => setWritingPrompt(null)}
                onUseTitle={(title) => update({ title })}
                canUseTitle={isDraft && !state.title.trim()}
                quiet={hasContent}
                compact={!isDraft}
              />
            )}

            {isSkyPrompt(state.writingPrompt) && !state.circlePromptId && !focusMode && (
              <SkyPromptCard
                promptId={state.writingPrompt}
                onClose={() => setWritingPrompt(null)}
                onUseTitle={(title) => update({ title })}
                canUseTitle={isDraft && !state.title.trim()}
                compact={!isDraft}
              />
            )}

            {/* ── Cover image ──────────────────────────── */}
            <div className={focusMode ? "hidden" : ""}>
              {coverImageId ? (
                <figure className="entry-cover entry-cover-editor group border mb-2"
                  style={{ borderColor: "var(--border)" }}>
                  {/* Same look as the entry page: the whole picture, never cropped */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/api/images/${coverImageId}`} alt="" aria-hidden className="entry-cover-backdrop" />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/api/images/${coverImageId}`}
                    alt={state.coverImageAlt || "Cover"}
                    className="entry-cover-image"
                  />
                  <button
                    type="button"
                    onClick={() => { setCoverImageId(null); update({ coverImageAlt: "" }); setCoverAltOpen(false); }}
                    className="editor-cover-remove absolute top-2 right-2 rounded-full flex items-center justify-center transition-opacity"
                    style={{ background: "rgba(0,0,0,0.6)", color: "#fff" }}
                    aria-label="Remove cover image"
                  >×</button>
                </figure>
              ) : null}
              {coverImageId ? (
                coverAltOpen || state.coverImageAlt ? (
                  <div className="editor-cover-alt">
                    <label htmlFor="cover-alt">Alt text</label>
                    <textarea
                      id="cover-alt"
                      rows={2}
                      value={state.coverImageAlt}
                      autoFocus={coverAltOpen && !state.coverImageAlt}
                      onChange={(e) => update({ coverImageAlt: e.target.value.replace(/\n/g, " ") })}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") { e.preventDefault(); titleRef.current?.focus(); }
                        if (e.key === "Escape" && !state.coverImageAlt) { e.preventDefault(); setCoverAltOpen(false); }
                      }}
                      onBlur={() => { if (!state.coverImageAlt.trim()) setCoverAltOpen(false); }}
                      maxLength={1500}
                      placeholder="Describe the picture, e.g. “A heron standing in a grey river at dawn”"
                    />
                    <span className="editor-cover-alt-hint">
                      Read aloud by screen readers, and shown as the picture&rsquo;s description on the fediverse.
                    </span>
                  </div>
                ) : (
                  <button type="button" className="editor-cover-alt-add" onClick={() => setCoverAltOpen(true)}>
                    + Add alt text
                  </button>
                )
              ) : (
                <button
                  type="button"
                  onClick={() => coverFileRef.current?.click()}
                  disabled={isUploadingCover}
                  className="editor-add-cover-btn"
                >
                  {isUploadingCover ? (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="animate-spin">
                      <circle cx="12" cy="12" r="10" strokeDasharray="32" strokeDashoffset="12" />
                    </svg>
                  ) : (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="3" width="18" height="18" rx="2"/>
                      <circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>
                    </svg>
                  )}
                  Add cover image
                </button>
              )}
              <input
                ref={coverFileRef}
                type="file"
                accept="image/png,image/jpeg,image/gif,image/webp,image/avif"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) uploadCoverImage(file);
                  if (e.target) e.target.value = "";
                }}
              />
            </div>

            {/* ── Title ────────────────────────────────── */}
            {/* Wraps as it grows (a long title used to scroll sideways out of
                sight). Enter or ↓ at the end moves into the entry. */}
            <textarea
              value={state.title}
              rows={1}
              ref={titleRef}
              onChange={(e) => update({ title: e.target.value.replace(/[\r\n]+/g, " ") })}
              onKeyDown={(e) => {
                const el = e.currentTarget;
                const atEnd = el.selectionStart === el.value.length && el.selectionEnd === el.value.length;
                if (e.key === "Enter" || (e.key === "ArrowDown" && atEnd)) {
                  if (e.nativeEvent.isComposing) return;
                  e.preventDefault();
                  editor?.commands.focus("start");
                }
              }}
              placeholder="Title"
              className="editor-title-input"
              style={{ fontFamily: "var(--font-lora, Georgia, serif)", color: "var(--foreground)" }}
              aria-label="Entry title"
              maxLength={300}
            />

            {isNewAccount && hasOutsideLink && !focusMode && (
              <p className="editor-link-notice" role="note">
                Links to other sites are marked <em>nofollow</em> on Inkwell, and new accounts&apos; pages
                aren&apos;t shown to search engines. Posts with outside links from new accounts appear on
                your journal straight away, and in Explore once you&apos;ve joined in (inked, stamped or
                commented on someone&apos;s writing, or made a pen pal) or after your first month.
                Inkwell is for personal writing — accounts made to promote a business or build links are
                removed.{" "}
                <a href="/guidelines#not-welcome" target="_blank" rel="noopener">Guidelines</a>
              </p>
            )}

            {/* ── Inline category picker (desktop) / settings link (mobile) ─── */}
            {!focusMode && (
              <div className="editor-inline-category">
                {isMobileLayout ? (
                  <div className="editor-inline-row">
                  <button
                    type="button"
                    onClick={() => setShowSettings(true)}
                    className="editor-inline-margins-link"
                    aria-label="Open entry settings (privacy, category, tags, summary)"
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <circle cx="12" cy="12" r="3"/>
                      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
                    </svg>
                    Entry settings
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polyline points="9 6 15 12 9 18"/>
                    </svg>
                  </button>
                  {metaCollapsed && (
                    <button type="button" className="editor-meta-collapsed" onClick={() => setMetaOpen(true)}>
                      <span aria-hidden="true">＋</span> Mood, music, place
                    </button>
                  )}
                  </div>
                ) : (
                  <select
                    value={state.category ?? ""}
                    onChange={(e) => update({ category: e.target.value || null })}
                    className="editor-inline-category-select"
                    aria-label="Category"
                  >
                    <option value="">+ Add category</option>
                    {CATEGORIES.map((cat) => (
                      <option key={cat.value} value={cat.value}>{cat.label}</option>
                    ))}
                  </select>
                )}
              </div>
            )}

            {/* ── Mood + music strip ──────────────────── */}
            {/* On a phone it's one tap-to-open row until something's in it;
                open, it took three rows before the first line of writing. */}
            {metaCollapsed ? (
              <div className="editor-meta-strip editor-meta-strip-collapsed" />
            ) : (
            <div className={`editor-meta-strip${focusMode ? " hidden" : ""}`}>
              <UserpicPicker
                value={state.userpicId}
                onChange={(id) => update({ userpicId: id })}
                avatarUrl={myAvatarUrl}
                size={30}
                label="Userpic"
              />
              <MoodInput
                value={state.mood}
                moodKey={state.moodKey}
                theme={moodTheme}
                onChange={({ mood, moodKey }) => update({ mood, moodKey })}
                onThemeChange={changeMoodTheme}
              />
              <span style={{ color: "var(--border)" }} aria-hidden="true">·</span>
              <MusicInput value={state.music} onChange={(v) => { setNowPlayingNote(null); setStaleListen(null); update({ music: v }); }}
                fediverse={!!currentMusicMetadata && currentMusicMetadata.service !== "listenbrainz" && currentMusicMetadata.service !== "musicbrainz"} checking={musicLookup}
                onNowPlaying={listenBrainzUser ? fillNowPlaying : undefined} nowPlayingBusy={nowPlayingBusy} />
              <span style={{ color: "var(--border)" }} aria-hidden="true">·</span>
              <LocationInput value={state.location} onChange={(v) => update({ location: v })} />
            </div>
            )}

            {/* ── The song, filled in from ListenBrainz ─ */}
            {!focusMode && (listenedTrack || nowPlayingNote) && (
              <div className="mb-4">
                {listenedTrack && <ListeningCard track={listenedTrack} compact />}
                {nowPlayingNote && (
                  <p className="text-xs mt-2" style={{ color: "var(--muted)" }} role="status">
                    {nowPlayingNote}
                    {staleListen && (
                      <>
                        {" "}
                        <button
                          type="button"
                          className="underline"
                          style={{ color: "var(--accent)" }}
                          onClick={() => {
                            setMusicMetadata(staleListen.music_metadata);
                            update({ music: staleListen.music });
                            setStaleListen(null);
                            setNowPlayingNote(null);
                          }}
                        >
                          Use it anyway
                        </button>
                      </>
                    )}
                  </p>
                )}
              </div>
            )}

            {/* ── Music embed preview ─────────────────── */}
            {musicEmbed && !focusMode && (
              <div className="music-embed-container mb-4">
                <div className="flex items-center gap-1.5 mb-2">
                  {musicEmbed.service === "spotify" ? <SpotifyIcon size={12} /> :
                   musicEmbed.service === "youtube" ? <YouTubeIcon size={12} /> :
                   musicEmbed.fediverse ? null :
                   <AppleMusicIcon size={12} />}
                  <span className="text-xs" style={{ color: "var(--muted)" }}>
                    {musicEmbed.title ? `${musicEmbed.label} · ${musicEmbed.title}` : `${musicEmbed.label} preview`}
                  </span>
                </div>
                <div className="rounded-xl overflow-hidden border" style={{ borderColor: "var(--border)" }}>
                  <iframe
                    src={musicEmbed.embedUrl}
                    width="100%"
                    height={musicEmbed.aspect === "video" ? undefined : Math.min(musicEmbed.height, musicEmbed.fediverse ? 400 : 152)}
                    style={musicEmbed.aspect === "video" ? { aspectRatio: "16 / 9", height: "auto", maxWidth: 480 } : undefined}
                    sandbox={musicEmbed.fediverse ? "allow-same-origin allow-scripts allow-popups allow-forms" : undefined}
                    frameBorder="0"
                    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                    loading="lazy"
                    title={`${musicEmbed.label} embed`}
                    className="block"
                  />
                </div>
              </div>
            )}

            {/* ── Formatting toolbar ─────────────────── */}
            {/* The slot keeps the toolbar's place when, on a phone, it moves
                down to sit on the keyboard. Tapping a button mustn't take the
                cursor out of the entry. */}
            <div className="editor-toolbar-slot">
            <div className="editor-toolbar-container" onMouseDown={(e) => {
              if ((e.target as HTMLElement).closest("button")) e.preventDefault();
            }}>
              <EditorToolbar editor={editor} htmlMode={htmlMode} onToggleHtml={toggleHtmlMode}
                onUploadImage={(file) => uploadImage(file, editor)} isUploading={isUploadingImage}
                focusMode={focusMode} onToggleFocus={() => setFocusMode((v) => !v)}
                comfortMode={comfortMode} onToggleComfort={() => setComfortMode((v) => !v)}
                wide={widePage} onToggleWide={toggleWidePage}
                onLink={() => openLinkRef.current()}
                onInsertCircle={() => setCirclePickerOpen(true)}
                onInsertLinkEmbed={() => setLinkEmbedOpen(true)}
                onInsertGallery={openGalleryEditor}
                onDraw={openSketch}
                previewLabel={previewLabel} onPreview={() => { void openPreview(); }}
                deleteLabel={deleteLabel} onDelete={requestDelete} />
            </div>
            </div>

            {/* ── Bubble menu (below selection, 80px offset to clear native popup) ── */}
            {editor && !htmlMode && !(isTouchDevice && isMobileLayout) && (
              <EditorBubbleMenu
                editor={editor}
                isTouchDevice={isTouchDevice}
                onShow={() => setBubbleVisible(true)}
                onHide={() => setBubbleVisible(false)}
                onShouldShowLog={debugMode ? handleShouldShowLog : undefined}
                onLink={() => openLinkRef.current()}
              />
            )}

            {editor && slash && !htmlMode && (
              <SlashMenu
                editor={editor}
                range={slash}
                items={slashItems}
                activeIndex={Math.min(slashIndex, Math.max(0, slashItems.length - 1))}
                onPick={pickSlash}
                onHover={setSlashIndex}
              />
            )}
            {editor && linkOpen && (
              <LinkPopover editor={editor} onClose={() => setLinkOpen(false)} />
            )}

            {/* ── Debug overlay (activate via ?debug=1) ── */}
            {debugMode && editor && (
              <EditorDebugOverlay editor={editor} isTouchDevice={isTouchDevice} bubbleVisible={bubbleVisible} shouldShowLogs={shouldShowLogs} />
            )}

            {/* FloatingMenu removed — toolbar has all the same options */}
            <input ref={floatingImageRef} type="file" accept="image/png,image/jpeg,image/gif,image/webp,image/avif"
              className="hidden" onChange={(e) => {
                const file = e.target.files?.[0];
                if (file && editor) uploadImage(file, editor);
                if (e.target) e.target.value = "";
              }} />

            {/* ── Focus mode hint ───────────────────── */}
            {focusMode && (
              <div className="flex items-center justify-center py-1.5">
                <span className="text-xs" style={{ color: "var(--muted)" }}>
                  Focus mode · Press <kbd className="px-1 py-0.5 rounded text-xs" style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>Esc</kbd> to exit
                </span>
              </div>
            )}

            {/* ── Writing area ──────────────────────── */}
            <div className="editor-writing-area">
              {htmlMode ? (
                <>
                  <div className="flex items-center gap-2 pb-3">
                    <span className="text-xs font-medium px-2 py-0.5 rounded-full"
                      style={{ background: "var(--accent-light)", color: "var(--accent)" }}>
                      HTML mode
                    </span>
                    <span className="text-xs" style={{ color: "var(--muted)" }}>
                      Use &lt;marquee&gt;, &lt;style&gt;, CSS animations — go wild!
                    </span>
                  </div>
                  <textarea
                    value={htmlSource}
                    onChange={(e) => {
                      setHtmlSource(e.target.value);
                      setHasContent(!!e.target.value.trim());
                      markUnsaved();
                      scheduleAutosave();
                    }}
                    className="w-full min-h-[55vh] py-4 px-3 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                    style={{
                      fontFamily: "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, monospace",
                      fontSize: "13px",
                      lineHeight: "1.6",
                      borderColor: "var(--border)",
                      background: "var(--surface)",
                      color: "var(--foreground)",
                      resize: "vertical",
                      tabSize: 2,
                    }}
                    placeholder={`<!-- Write your HTML + CSS here! Examples:\n\n<style>\n  .glow {\n    color: #ff0;\n    text-shadow: 0 0 10px #ff0, 0 0 20px #ff0;\n    animation: pulse 2s infinite;\n  }\n  @keyframes pulse {\n    0%, 100% { opacity: 1; }\n    50% { opacity: 0.5; }\n  }\n</style>\n\n<marquee>This scrolls across the page!</marquee>\n<div class="glow">Glowing text!</div>\n-->`}
                    spellCheck={false}
                  />
                </>
              ) : (
                <div ref={editorWrapRef} style={{ position: "relative" }}>
                  {editor && <BlockHandle editor={editor} containerRef={editorWrapRef} />}
                  <EditorContent editor={editor} />
                  {mentionQuery !== null && mentionUsers.length > 0 && mentionPos && (
                    <div style={{ position: "absolute", top: mentionPos.top, left: mentionPos.left, zIndex: 50, width: 280 }}>
                      <MentionDropdown
                        users={mentionUsers}
                        activeIndex={mentionIndex}
                        onSelect={(user) => {
                          const idx = mentionUsers.findIndex((u) => u.id === user.id);
                          if (idx >= 0) insertMentionRef.current(idx);
                        }}
                        position="below"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Word count footer */}
            <div className="editor-word-count">
              {htmlMode
                ? `${htmlSource.length.toLocaleString()} characters`
                : `${wordCount.toLocaleString()} ${wordCount === 1 ? "word" : "words"}${wordCount >= 50 ? ` · ${readingMinutes(wordCount)} min read` : ""}`}
            </div>

          </div>{/* end .editor-paper */}
        </main>

        {/* ── Settings panel — "The Margins" ──────────────── */}
        {showSettings && (() => {
          const settingsPanelInner = (
          <aside className="editor-settings-panel">
            <div className="editor-settings-header">
              <span className="editor-settings-heading">Entry Settings</span>
              <button type="button" onClick={toggleSettings}
                className="editor-settings-close" aria-label="Close settings">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="13 17 18 12 13 7"/>
                </svg>
              </button>
            </div>
            <div className="editor-settings-body">

              {/* Privacy */}
              <div className="editor-settings-section">
                <div className="editor-settings-label">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                  </svg>
                  Who can read it
                </div>
                <select value={state.privacy}
                  onChange={(e) => update({ privacy: e.target.value as Privacy, customFilterId: null })}
                  className="editor-settings-select">
                  {state.circleId ? (
                    <>
                      <option value="public">🌍 Public</option>
                      <option value="circle">◎ Circle members only</option>
                    </>
                  ) : (
                    <>
                      {PRIVACY_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.icon} {opt.label}</option>
                      ))}
                      {isPlus && hasStripeConnect && hasWriterPlan && (
                        <option value="paid">💰 Paid subscribers only</option>
                      )}
                    </>
                  )}
                </select>
                {state.privacy === "circle" ? (
                  <div className="editor-settings-hint" style={{ marginTop: 8 }}>
                    Only members of the circle can read it. It isn&rsquo;t sent to the fediverse.
                  </div>
                ) : state.circleId ? (
                  <div className="editor-settings-hint" style={{ marginTop: 8 }}>
                    It&rsquo;s posted in a circle, so it&rsquo;s either public or for the circle&rsquo;s members.
                  </div>
                ) : state.privacy === "public" ? (
                  <div className="editor-settings-hint" style={{ marginTop: 8 }}>
                    Anyone can read it, here and on the fediverse.
                  </div>
                ) : state.privacy === "friends_only" ? (
                  <div className="editor-settings-hint" style={{ marginTop: 8 }}>
                    Only your pen pals can read it.
                  </div>
                ) : state.privacy === "private" ? (
                  <div className="editor-settings-hint" style={{ marginTop: 8 }}>
                    Only you can read it.
                  </div>
                ) : null}

                {state.privacy === "paid" && (
                  <div className="editor-settings-hint" style={{ marginTop: 8 }}>
                    Only your paid subscribers can read this entry.
                  </div>
                )}
                {state.privacy === "custom" && (
                  <div style={{ marginTop: 8 }}>
                    {!filtersLoaded ? (
                      <span className="editor-settings-hint">Loading filters...</span>
                    ) : filters.length === 0 ? (
                      <div className="editor-settings-hint">
                        No filters yet.{" "}
                        <NextLink href="/settings/filters" style={{ color: "var(--accent)", textDecoration: "underline" }}>
                          Create one
                        </NextLink>
                      </div>
                    ) : (
                      <select
                        value={state.customFilterId ?? ""}
                        onChange={(e) => update({ customFilterId: e.target.value || null })}
                        className="editor-settings-select">
                        <option value="">Select a filter...</option>
                        {filters.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.name} ({f.member_ids.length} {f.member_ids.length === 1 ? "member" : "members"})
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                )}
              </div>

              {/* Content Warning */}
              <div className="editor-settings-section">
                <div className="editor-settings-label">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                  </svg>
                  Content Warning
                </div>
                <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 13 }}>
                  <input type="checkbox" checked={state.sensitive}
                    onChange={(e) => update({ sensitive: e.target.checked })} />
                  This entry contains sensitive content
                </label>
                {state.sensitive && (
                  <div style={{ marginTop: 8 }}>
                    <input type="text" value={state.contentWarning}
                      onChange={(e) => update({ contentWarning: e.target.value })}
                      placeholder="Describe the content (optional)"
                      maxLength={200}
                      className="editor-settings-input" />
                    <span className="editor-settings-hint">
                      Sensitive entries are hidden from Explore by default. Readers can opt in.
                    </span>
                  </div>
                )}
              </div>

              {/* Date */}
              <div className="editor-settings-section">
                <div className="editor-settings-label">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
                  </svg>
                  Date
                </div>
                <input type="datetime-local" value={state.publishedAt}
                  max={isDraft ? undefined : toLocalInput(new Date().toISOString())}
                  onChange={(e) => update({ publishedAt: e.target.value })}
                  aria-label="Entry date"
                  className="editor-settings-input" />
                {isFutureDate(state.publishedAt) && !isDraft ? (
                  <span className="editor-settings-hint" style={{ color: "var(--danger)" }}>
                    A published entry can&apos;t be dated in the future. Pick today or earlier.
                  </span>
                ) : isFutureDate(state.publishedAt) ? (
                  <span className="editor-settings-hint">
                    {wasScheduled && state.publishedAt === loadedPublishedAt
                      ? "Scheduled. It will publish itself at this time. Clear the date to unschedule it."
                      : "Press Schedule and this entry will publish itself at this time."}
                  </span>
                ) : (
                  <span className="editor-settings-hint">
                    {!state.publishedAt
                      ? "Leave empty to use the date you publish."
                      : isDraft
                        ? "This entry will be published with this date."
                        : "Changing it moves the entry to that date on your profile and in feeds."}
                  </span>
                )}
                {isDraft && state.publishedAt && (
                  <button type="button" onClick={() => update({ publishedAt: "" })}
                    className="editor-settings-hint"
                    style={{ background: "none", border: 0, padding: 0, cursor: "pointer", textDecoration: "underline" }}>
                    Clear date
                  </button>
                )}
              </div>

              {/* Tags */}
              <div className="editor-settings-section">
                <div className="editor-settings-label">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>
                  </svg>
                  Tags
                </div>
                <TagInput value={state.tags} onChange={(v) => update({ tags: v })} />
                <div className="editor-settings-hint">Press Enter or a comma after each one. Tags become hashtags on the fediverse.</div>
              </div>

              {/* Category */}
              <div className="editor-settings-section">
                <div className="editor-settings-label">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
                  </svg>
                  Category
                </div>
                <select
                  value={state.category ?? ""}
                  onChange={(e) => update({ category: e.target.value || null })}
                  className="editor-settings-select">
                  <option value="">No category</option>
                  {CATEGORIES.map((cat) => (
                    <option key={cat.value} value={cat.value}>{cat.label}</option>
                  ))}
                </select>
              </div>

              {/* Series */}
              <div className="editor-settings-section">
                <div className="editor-settings-label">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M16 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
                  </svg>
                  Series
                </div>
                {!seriesLoaded ? (
                  <span className="editor-settings-hint">Loading series...</span>
                ) : seriesOptions.length === 0 ? (
                  <div className="editor-settings-hint">
                    No series yet.{" "}
                    <NextLink href="/settings/series" style={{ color: "var(--accent)", textDecoration: "underline" }}>
                      Create one
                    </NextLink>
                  </div>
                ) : (
                  <select
                    value={state.seriesId ?? ""}
                    onChange={(e) => update({ seriesId: e.target.value || null })}
                    className="editor-settings-select">
                    <option value="">No series</option>
                    {seriesOptions.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title} ({s.entry_count} {s.entry_count === 1 ? "entry" : "entries"})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Excerpt */}
              <div className="editor-settings-section">
                <div className="editor-settings-label">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="17" y1="10" x2="3" y2="10"/><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="14" x2="3" y2="14"/><line x1="17" y1="18" x2="3" y2="18"/>
                  </svg>
                  Excerpt
                </div>
                <textarea
                  value={state.excerpt}
                  onChange={(e) => update({ excerpt: e.target.value })}
                  placeholder="A short summary…"
                  maxLength={300}
                  rows={2}
                  className="editor-settings-textarea"
                />
                <div className="editor-settings-hint" style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>Auto-filled if blank</span>
                  <span>{state.excerpt.length}/300</span>
                </div>
              </div>

              {/* Poll (Plus-only) */}
              {isPlus && (
                <div className="editor-settings-section">
                  <div className="editor-settings-label">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="4" y="14" width="4" height="6" rx="1"/><rect x="10" y="8" width="4" height="12" rx="1"/><rect x="16" y="4" width="4" height="16" rx="1"/>
                    </svg>
                    Poll
                  </div>
                  {pollLocked ? (
                    <div className="text-xs p-3 rounded-lg" style={{ background: "var(--background)", color: "var(--muted)" }}>
                      Poll is locked after receiving votes. It cannot be edited.
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3">
                      <label className="flex items-center gap-2.5 cursor-pointer text-[13px]" style={{ color: "var(--foreground)" }}>
                        <input
                          type="checkbox"
                          checked={pollEnabled}
                          onChange={(e) => setPollEnabled(e.target.checked)}
                          className="rounded"
                        />
                        Add a poll to this entry
                      </label>
                      {pollEnabled && (
                        <>
                          <input
                            type="text"
                            value={pollQuestion}
                            onChange={(e) => setPollQuestion(e.target.value)}
                            placeholder="Ask a question..."
                            maxLength={500}
                            className="editor-settings-input"
                          />
                          {pollOptions.map((opt, i) => (
                            <div key={i} className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={opt}
                                onChange={(e) => {
                                  const next = [...pollOptions];
                                  next[i] = e.target.value;
                                  setPollOptions(next);
                                }}
                                placeholder={`Option ${i + 1}`}
                                maxLength={200}
                                className="editor-settings-input flex-1"
                                style={{ marginBottom: 0 }}
                              />
                              {pollOptions.length > 2 && (
                                <button
                                  type="button"
                                  onClick={() => setPollOptions(pollOptions.filter((_, j) => j !== i))}
                                  className="text-xs px-1.5 py-1 rounded transition-colors"
                                  style={{ color: "var(--muted)" }}
                                  title="Remove option"
                                >
                                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                                    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                                  </svg>
                                </button>
                              )}
                            </div>
                          ))}
                          {pollOptions.length < 10 && (
                            <button
                              type="button"
                              onClick={() => setPollOptions([...pollOptions, ""])}
                              className="text-xs font-medium transition-colors"
                              style={{ color: "var(--accent)" }}
                            >
                              + Add option
                            </button>
                          )}
                          <div>
                            <span className="editor-settings-hint">Close date (optional)</span>
                            <input
                              type="datetime-local"
                              value={pollClosesAt}
                              onChange={(e) => setPollClosesAt(e.target.value)}
                              min={new Date().toISOString().slice(0, 16)}
                              className="editor-settings-input"
                            />
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}

              {((newsletterEnabled && state.privacy === "public") || fediverseAccounts.length > 0 || (myCircles && (myCircles.length > 0 || !!state.circleId))) && (
                <div className="editor-settings-group">Sharing</div>
              )}

              {/* Newsletter section — only when enabled + public */}
              {newsletterEnabled && state.privacy === "public" && (
                <div className="editor-settings-section">
                  <div className="editor-settings-label">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>
                    </svg>
                    Newsletter
                  </div>
                  {alreadySent ? (
                    <div className="text-xs p-3 rounded-lg" style={{ background: "var(--background)", color: "var(--muted)" }}>
                      This entry was already sent as a newsletter.
                    </div>
                  ) : alreadyQueued ? (
                    <div className="text-xs p-3 rounded-lg" style={{ background: "var(--background)", color: "var(--muted)" }}>
                      This entry is waiting for your next digest.{" "}
                      <NextLink href="/settings/newsletter" className="font-medium" style={{ color: "var(--accent)" }}>See what&apos;s waiting</NextLink>
                    </div>
                  ) : newsletterMode !== "each" ? (
                    <div className="flex flex-col gap-2">
                      <label className="flex items-center gap-2.5 cursor-pointer text-[13px]" style={{ color: "var(--foreground)" }}>
                        <input
                          type="checkbox"
                          checked={sendNewsletter}
                          onChange={(e) => newsletterBoxChanged(e.target.checked)}
                          className="rounded"
                        />
                        Add to my next digest
                      </label>
                      <div className="editor-settings-hint">
                        {newsletterMode === "weekly"
                          ? "Goes out with your weekly digest."
                          : `Goes out once ${digestCount} posts are waiting.`}{" "}
                        <NextLink href="/settings/newsletter" style={{ color: "var(--accent)" }}>Change</NextLink>
                      </div>
                    </div>
                  ) : sendsThisMonth >= sendLimit ? (
                    <div className="text-xs p-3 rounded-lg" style={{ background: "var(--background)", color: "var(--muted)" }}>
                      You&apos;ve used all {sendLimit} newsletter sends this month.{" "}
                      {!isPlus ? (
                        <NextLink href="/settings/billing" className="font-medium" style={{ color: "var(--accent)" }}>Upgrade to Plus</NextLink>
                      ) : (
                        <span>Resets next month.</span>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3">
                      <label className="flex items-center gap-2.5 cursor-pointer text-[13px]" style={{ color: "var(--foreground)" }}>
                        <input
                          type="checkbox"
                          checked={sendNewsletter}
                          onChange={(e) => newsletterBoxChanged(e.target.checked)}
                          className="rounded"
                        />
                        Send to email subscribers
                      </label>
                      {sendNewsletter && (
                        <>
                          <div className="editor-settings-hint">
                            {subscriberCount} {subscriberCount === 1 ? "subscriber" : "subscribers"} will receive this
                            <span className="ml-1">({sendLimit - sendsThisMonth} {sendLimit - sendsThisMonth === 1 ? "send" : "sends"} remaining this month)</span>
                          </div>
                          <input
                            type="text"
                            value={newsletterSubject}
                            onChange={(e) => setNewsletterSubject(e.target.value)}
                            placeholder={state.title || "Email subject line"}
                            maxLength={200}
                            className="editor-settings-input"
                          />
                          <div className="editor-settings-hint">Subject line (defaults to entry title)</div>
                          {isPlus && (
                            <div className="flex flex-col gap-2">
                              <label className="flex items-center gap-2.5 cursor-pointer text-[13px]" style={{ color: "var(--foreground)" }}>
                                <input
                                  type="checkbox"
                                  checked={scheduleSend}
                                  onChange={(e) => setScheduleSend(e.target.checked)}
                                  className="rounded"
                                />
                                Schedule for later
                              </label>
                              {scheduleSend && (
                                <input
                                  type="datetime-local"
                                  value={scheduledAt}
                                  onChange={(e) => setScheduledAt(e.target.value)}
                                  min={new Date().toISOString().slice(0, 16)}
                                  className="editor-settings-input"
                                />
                              )}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Cross-post section — shown when user has fediverse accounts with write scope */}
              {(() => {
                const writeAccounts = fediverseAccounts.filter(a => {
                  const scope = a.token_scope || "";
                  return scope.includes("write:statuses") || scope.includes("write");
                });
                const readOnlyAccounts = fediverseAccounts.filter(a => {
                  const scope = a.token_scope || "";
                  return !(scope.includes("write:statuses") || scope.includes("write"));
                });
                if (fediverseAccounts.length === 0) return null;
                return (
                  <div className="editor-settings-section">
                    <div className="editor-settings-label">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="10" /><path d="M2 12h20" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                      </svg>
                      Cross-post
                    </div>
                    {state.privacy !== "public" ? (
                      <div className="text-xs p-3 rounded-lg" style={{ background: "var(--background)", color: "var(--muted)" }}>
                        Cross-posting is only available for public entries.
                      </div>
                    ) : writeAccounts.length > 0 ? (
                      <div className="flex flex-col gap-2">
                        {writeAccounts.map(account => (
                          <label key={account.id} className="flex items-center gap-2.5 cursor-pointer text-[13px]" style={{ color: "var(--foreground)" }}>
                            <input
                              type="checkbox"
                              checked={crosspostTo.has(account.id)}
                              onChange={(e) => {
                                const next = new Set(crosspostTo);
                                if (e.target.checked) next.add(account.id);
                                else next.delete(account.id);
                                setCrosspostTo(next);
                              }}
                              className="rounded"
                            />
                            <span className="flex items-center gap-1.5 min-w-0">
                              {account.remote_avatar_url && (
                                <img src={account.remote_avatar_url} alt="" className="w-4 h-4 rounded-full flex-shrink-0" />
                              )}
                              <span className="truncate">@{account.remote_acct}</span>
                              {account.kind === "bluesky" && (
                                <span className="flex-shrink-0" style={{ color: "var(--muted)" }}>· Bluesky</span>
                              )}
                            </span>
                          </label>
                        ))}
                        <div className="editor-settings-hint">
                          A short preview with a link back here is posted from each account you tick
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-2">
                        <div className="text-xs p-3 rounded-lg" style={{ background: "var(--background)", color: "var(--muted)" }}>
                          Your linked accounts need upgraded permissions for cross-posting.
                        </div>
                        {readOnlyAccounts.length > 0 && (
                          <NextLink
                            href="/settings/fediverse"
                            className="text-xs font-medium"
                            style={{ color: "var(--accent)" }}
                          >
                            Upgrade permissions &rarr;
                          </NextLink>
                        )}
                      </div>
                    )}
                    {fediverseAccounts.length === 0 && (
                      <NextLink
                        href="/settings/fediverse"
                        className="text-xs font-medium"
                        style={{ color: "var(--accent)" }}
                      >
                        Link a Mastodon account &rarr;
                      </NextLink>
                    )}
                  </div>
                );
              })()}

              {/* Circle: also share the entry in one of the writer's circles.
                  It used to be the first thing in this panel, where most people
                  didn't know what to put; arriving from a circle's page still
                  sets it for you. */}
              {myCircles && (myCircles.length > 0 || state.circleId) && (
                <div className="editor-settings-section">
                  <div className="editor-settings-label">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="5"/>
                    </svg>
                    Post in a circle
                  </div>
                  <select
                    value={state.circleId ?? ""}
                    onChange={(e) => {
                      const id = e.target.value || null;
                      // In a circle a post is public or for members; leaving
                      // one drops "members only" to private, never to public.
                      const privacy: Privacy = id
                        ? (state.privacy === "public" || state.privacy === "circle" ? state.privacy : "circle")
                        : (state.privacy === "circle" ? "private" : state.privacy);
                      update({ circleId: id, circlePromptId: null, privacy, customFilterId: null });
                      if (!id) setCircleAsPrompt(false);
                    }}
                    aria-label="Post in a circle"
                    className="editor-settings-select">
                    <option value="">No, just my journal</option>
                    {(myCircles ?? []).map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                    {state.circleId && !(myCircles ?? []).some((c) => c.id === state.circleId) && (
                      <option value={state.circleId}>A circle you&rsquo;ve left</option>
                    )}
                  </select>
                  <div className="editor-settings-hint" style={{ marginTop: 6 }}>
                    {!state.circleId
                      ? "Also share this entry in one of your circles. It stays on your journal either way."
                      : state.circlePromptId
                        ? <>An answer in the thread &ldquo;{answering?.title || "…"}&rdquo;. It stays on your journal too.</>
                        : "Starts a new thread there and shows in members' Feeds. It stays on your journal too."}
                  </div>
                  {state.circleId && !state.circlePromptId &&
                    ["owner", "moderator"].includes(circleRole ?? "") && (
                    <label className="editor-circle-prompt-toggle">
                      <input
                        type="checkbox"
                        checked={circleAsPrompt}
                        onChange={(e) => setCircleAsPrompt(e.target.checked)}
                      />
                      <span>
                        <strong>Pin as the circle&rsquo;s prompt</strong>
                        <span>
                          {pinnedPrompt && pinnedPrompt.id !== savedEntryId
                            ? <>Replaces the pinned prompt, &ldquo;{pinnedPrompt.title || "Untitled"}&rdquo;. Members are told when you publish.</>
                            : "It's pinned at the top of the circle, and members are told when you publish."}
                        </span>
                      </span>
                    </label>
                  )}
                </div>
              )}

            </div>
          </aside>
          );
          if (isMobileLayout && typeof document !== "undefined") {
            return createPortal(
              <>
                <div
                  className="editor-settings-sheet-backdrop"
                  onClick={() => setShowSettings(false)}
                  aria-hidden="true"
                />
                <div
                  className="editor-settings-sheet"
                  role="dialog"
                  aria-modal="true"
                  aria-label="Entry settings"
                >
                  <div className="editor-settings-sheet-handle" onClick={() => setShowSettings(false)}>
                    <div className="editor-settings-sheet-handle-bar" />
                  </div>
                  {settingsPanelInner}
                </div>
              </>,
              document.body,
            );
          }
          return settingsPanelInner;
        })()}
      </div>

      <PublishReview
        anchorRef={publishBtnRef}
        open={reviewOpen && isDraft}
        scheduling={scheduledLabel}
        lines={reviewOpen ? reviewLines() : []}
        busy={isPublishing}
        onCancel={() => setReviewOpen(false)}
        onOpenSettings={() => { setReviewOpen(false); setShowSettings(true); }}
        onConfirm={() => { setReviewOpen(false); void handlePublish(); }}
      />

      <DeleteDialog
        open={deleteOpen}
        title={deleteCopy.title}
        body={deleteCopy.body}
        confirmLabel={deleteCopy.confirm}
        busyLabel={deleteCopy.busy}
        busy={deleteBusy}
        error={deleteError}
        onConfirm={() => { void confirmDelete(); }}
        onCancel={closeDeleteDialog}
      />

      {/* Circle embed picker modal */}
      {circlePickerOpen && (
        <CirclePickerModal
          onSelect={(attrs) => {
            editor?.chain().focus().insertCircleEmbed(attrs).run();
            setCirclePickerOpen(false);
          }}
          onClose={() => setCirclePickerOpen(false)}
        />
      )}

      {/* Link embed picker modal */}
      {linkEmbedOpen && (
        <LinkEmbedModal
          onSelect={(attrs) => {
            editor?.chain().focus().insertLinkEmbed(attrs).run();
            setLinkEmbedOpen(false);
          }}
          onClose={() => setLinkEmbedOpen(false)}
        />
      )}

      {pictureNote && (
        <div
          className={`editor-picture-note${pictureNote.error ? " editor-picture-note-error" : ""}`}
          role={pictureNote.error ? "alert" : "status"}
        >
          <span>{pictureNote.text}</span>
          {pictureNote.error && storageExceeded && (
            <a href="/settings/billing#storage" target="_blank" rel="noopener">See your storage</a>
          )}
          <button type="button" onClick={() => setPictureNote("")} aria-label="Dismiss">×</button>
        </div>
      )}

      {sketchOpen && <SketchPad onClose={() => setSketchOpen(false)} onSave={saveSketch} />}

      {/* Photo gallery editor modal */}
      {galleryEditorOpen && (
        <GalleryEditorPanel
          initialAttrs={editingGalleryAttrs}
          isPlus={isPlus}
          onDone={(attrs) => {
            if (editingGalleryAttrs) {
              editor?.chain().focus().updatePhotoGallery(attrs).run();
            } else {
              editor?.chain().focus().insertPhotoGallery(attrs).run();
            }
            setGalleryEditorOpen(false);
            setEditingGalleryAttrs(undefined);
          }}
          onCancel={() => {
            setGalleryEditorOpen(false);
            setEditingGalleryAttrs(undefined);
          }}
          onDelete={() => {
            editor?.chain().focus().deleteSelection().run();
            setGalleryEditorOpen(false);
            setEditingGalleryAttrs(undefined);
          }}
        />
      )}
    </div>
  );
}
