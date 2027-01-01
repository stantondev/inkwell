// Pictures dragged or pasted into an editor: find them, upload them, and say
// plainly what went wrong when something does. Shared by the entry editor and
// letters so both behave the same way.

import { batchImageBytes, resizeEntryImage } from "@/lib/image-utils";
import { NodeSelection, type EditorState } from "@tiptap/pm/state";

/** Image files carried by a drop or a paste (files first, then clipboard
 *  items, which is where a screenshot copied to the clipboard arrives). */
export function imageFilesFrom(data: DataTransfer | null | undefined): File[] {
  if (!data) return [];
  const found: File[] = [];
  const seen = new Set<string>();
  const add = (f: File | null) => {
    if (!f || !f.type.startsWith("image/")) return;
    const key = `${f.name}:${f.size}:${f.type}`;
    if (seen.has(key)) return;
    seen.add(key);
    found.push(f);
  };
  for (const f of Array.from(data.files ?? [])) add(f);
  for (const item of Array.from(data.items ?? [])) {
    if (item.kind === "file") add(item.getAsFile());
  }
  return found;
}

/** True when a drop or paste carries files, none of which are pictures. */
export function hasOnlyOtherFiles(data: DataTransfer | null | undefined): boolean {
  if (!data) return false;
  const files = Array.from(data.files ?? []);
  return files.length > 0 && files.every((f) => !f.type.startsWith("image/"));
}

export type UploadResult =
  | { ok: true; id: string; url: string }
  | { ok: false; storageFull: boolean; message: string };

const STORAGE_FULL = "Your picture storage is full.";

function messageFor(code: string | undefined): { storageFull: boolean; message: string } {
  if (code === "storage_limit_exceeded") return { storageFull: true, message: STORAGE_FULL };
  if (!code) return { storageFull: false, message: "That picture didn't upload. Try again in a moment." };
  if (/too large|too big|4 ?MB/i.test(code)) {
    return { storageFull: false, message: "That picture is too big (4 MB at most)." };
  }
  if (/type|format|supported/i.test(code)) {
    return { storageFull: false, message: "That kind of picture can't be added. Try a JPEG, PNG, GIF, WebP or AVIF." };
  }
  return { storageFull: false, message: code };
}

/** Resize and upload one picture. Never throws. */
const UNREADABLE = { storageFull: false, message: "That file couldn't be opened as a picture." };

export async function uploadImageFile(file: File): Promise<UploadResult> {
  let dataUri: string;
  try {
    dataUri = await resizeEntryImage(file);
  } catch {
    return { ok: false, ...UNREADABLE };
  }
  return uploadImageDataUri(dataUri);
}

/** Upload a picture that is already a data URI, as it is (a drawing made in
 *  the editor stays a PNG this way). Never throws. */
export async function uploadImageDataUri(dataUri: string): Promise<UploadResult> {
  try {
    const res = await fetch("/api/images", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image: dataUri }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, ...messageFor((body as { error?: string }).error) };
    const data = (body as { data?: { id: string; url?: string } }).data;
    if (!data?.id) return { ok: false, ...messageFor(undefined) };
    return { ok: true, id: data.id, url: data.url ?? `/api/images/${data.id}` };
  } catch {
    return { ok: false, ...messageFor(undefined) };
  }
}

export type BatchResult =
  | { ok: true; ids: string[] }
  | { ok: false; storageFull: boolean; message: string };

/** Resize and upload several pictures in one request (all or nothing). */
export async function uploadImageBatch(files: File[]): Promise<BatchResult> {
  const images: string[] = [];
  try {
    for (const f of files) images.push(await resizeEntryImage(f, batchImageBytes(files.length)));
  } catch {
    return { ok: false, ...UNREADABLE };
  }
  try {
    const res = await fetch("/api/images/batch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ images }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, ...messageFor((body as { error?: string }).error) };
    const data = (body as { data?: { id: string }[] }).data ?? [];
    return { ok: true, ids: data.map((d) => d.id) };
  } catch {
    return { ok: false, ...messageFor(undefined) };
  }
}

/** "Adding a picture…" / "Adding 3 pictures…" */
export function addingLabel(n: number): string {
  return n === 1 ? "Adding a picture…" : `Adding ${n} pictures…`;
}

/** Where a new picture should go so it never replaces or lands inside another:
 *  after a selected picture/gallery, or after the picture whose caption holds
 *  the cursor. `null` means "at the cursor" is fine. */
export function pictureInsertPoint(state: EditorState, pictureTypes: string[] = ["image"]): number | null {
  const sel = state.selection;
  if (sel instanceof NodeSelection) return sel.to;
  const { $from } = sel;
  for (let d = $from.depth; d > 0; d--) {
    if (pictureTypes.includes($from.node(d).type.name)) return $from.after(d);
  }
  return null;
}
