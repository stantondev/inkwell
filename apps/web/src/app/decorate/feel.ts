import { postToApp } from "@/lib/native-app";

/** A small tap you can feel: through the app where there is one, else the browser's own. */
export function tapFeel(style: "light" | "medium" | "success" = "light") {
  if (postToApp({ type: "haptic", style })) return;
  try {
    navigator.vibrate?.(style === "light" ? 6 : style === "medium" ? 14 : [10, 40, 14]);
  } catch {
    // not allowed here: nothing to feel
  }
}

export const calm = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
