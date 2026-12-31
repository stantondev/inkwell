import { SCENE_ANCHOR } from "@/lib/page-looks";

/**
 * How far across the screen a card takes stickers. For every card that's the
 * card. For a Look's scene on a computer it's the whole width of the picture,
 * which runs past the box its stickers are measured from (looks.css: the box
 * is always the phone's picture, so a sticker on the teapot stays on it).
 */
export function reachOf(host: HTMLElement): { left: number; top: number; right: number; bottom: number; width: number; height: number } {
  const { left, top, right, bottom, width, height } = host.getBoundingClientRect();
  if (host.dataset.stickerHost !== SCENE_ANCHOR) return { left, top, right, bottom, width, height };
  const css = getComputedStyle(host);
  if (css.getPropertyValue("--lk-wide").trim() !== "1") return { left, top, right, bottom, width, height };
  const l = left - width * (parseFloat(css.getPropertyValue("--lk-xl")) || 0);
  const r = right + width * (parseFloat(css.getPropertyValue("--lk-xr")) || 0);
  return { left: l, top, right: r, bottom, width: r - l, height };
}
