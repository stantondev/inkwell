/**
 * Resize an image file to a max dimension and return a data URI.
 * Used by both the welcome page and the profile settings form.
 */
export function resizeImage(
  file: File,
  maxSize = 400,
  quality = 0.85,
  format: "image/jpeg" | "image/png" = "image/jpeg"
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(url);

      const { naturalWidth: w, naturalHeight: h } = img;
      const cropSize = Math.min(w, h);
      const sx = (w - cropSize) / 2;
      const sy = (h - cropSize) / 2;
      const outSize = Math.min(cropSize, maxSize);

      const canvas = document.createElement("canvas");
      canvas.width = outSize;
      canvas.height = outSize;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas not supported"));
        return;
      }

      ctx.drawImage(img, sx, sy, cropSize, cropSize, 0, 0, outSize, outSize);

      const dataUri = canvas.toDataURL(format, quality);
      resolve(dataUri);
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Failed to load image"));
    };

    img.src = url;
  });
}

// Pictures in posts are shown as wide as the writing, so what keeps one sharp
// is its width. Ordinary pictures are limited by their longest side; a tall
// one (a phone screenshot, a long collage) is never squeezed narrower than
// ENTRY_MIN_WIDTH just because it's long. 900 is what a 3:4 portrait photo
// already came out at, so those and anything wider are unchanged.
export const ENTRY_MAX_SIDE = 1200;
export const ENTRY_MIN_WIDTH = 900;

// iPhones can't draw a canvas bigger than 16,777,216 pixels (they hand back a
// blank picture), so extremely long pictures are scaled to fit under that.
const MAX_CANVAS_PIXELS = 16_000_000;

// The API takes 4.2 MB per picture. A batch goes up in one request, which has
// to stay under ~24 MB once encoded as text.
const MAX_ENTRY_BYTES = 4_000_000;
const MAX_BATCH_BYTES = 18_000_000;

/** The size a picture for a post is saved at (never larger than it is). */
export function entryImageSize(width: number, height: number): { width: number; height: number } {
  let scale = Math.min(1, ENTRY_MAX_SIDE / Math.max(width, height));
  if (height > width) scale = Math.max(scale, Math.min(1, ENTRY_MIN_WIDTH / width));
  scale = Math.min(scale, Math.sqrt(MAX_CANVAS_PIXELS / (width * height)));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/** How big each picture may be when `count` of them are sent in one request. */
export function batchImageBytes(count: number): number {
  return Math.min(MAX_ENTRY_BYTES, Math.floor(MAX_BATCH_BYTES / Math.max(1, count)));
}

/**
 * Resize a picture for a post: keeps its shape, sized by entryImageSize, saved
 * as a JPEG at 0.8 quality (a little lower, then a little smaller, only if it
 * would otherwise be over `maxBytes`).
 */
export async function resizeEntryImage(file: File, maxBytes = MAX_ENTRY_BYTES): Promise<string> {
  if (file.type === "image/avif") {
    const kept = await keepSmallAvif(file, maxBytes);
    if (kept) return kept;
  }

  const img = await loadImage(file);
  let { width, height } = entryImageSize(img.naturalWidth, img.naturalHeight);
  for (;;) {
    for (const quality of [0.8, 0.7, 0.6]) {
      const dataUri = drawJpeg(img, width, height, quality);
      if (dataUriBytes(dataUri) <= maxBytes) return dataUri;
    }
    width = Math.max(1, Math.round(width * 0.8));
    height = Math.max(1, Math.round(height * 0.8));
  }
}

/** The size of the file inside a base64 data URI. */
function dataUriBytes(dataUri: string): number {
  return Math.floor(((dataUri.length - dataUri.indexOf(",") - 1) * 3) / 4);
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Failed to load image"));
    };
    img.src = url;
  });
}

function drawJpeg(img: HTMLImageElement, width: number, height: number, quality: number): string {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL("image/jpeg", quality);
}

// AVIF is usually much smaller than the JPEG we'd re-encode it to, so one
// that's already within the size we'd resize to is uploaded untouched
// (readers that can't show AVIF get a JPEG copy from /api/images). If this
// browser can't even decode it, it's still uploaded as is when small enough.
function keepSmallAvif(file: File, maxBytes: number): Promise<string | null> {
  if (file.size > maxBytes) return Promise.resolve(null);

  const asDataUri = () =>
    new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        const uri = typeof reader.result === "string" ? reader.result : null;
        resolve(uri && uri.startsWith("data:image/avif;base64,") ? uri : null);
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });

  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const fits = entryImageSize(img.naturalWidth, img.naturalHeight).width >= img.naturalWidth;
      resolve(fits ? asDataUri() : null);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(asDataUri());
    };
    img.src = url;
  });
}

/**
 * Resize a background image — keeps aspect ratio (no crop), max dimension limited.
 */
export async function resizeBackgroundImage(
  file: File,
  maxDimension = 1920,
  quality = 0.7
): Promise<string> {
  const img = await loadImage(file);
  const { naturalWidth: w, naturalHeight: h } = img;
  const scale = Math.min(1, maxDimension / Math.max(w, h));
  return drawJpeg(img, Math.round(w * scale), Math.round(h * scale), quality);
}
