/**
 * Whether a Look shows its day or its evening: evening on a screen in dark
 * mode, whatever the time; otherwise the reader's own clock decides. The one
 * rule for the page, the scene and Decorate.
 */
export const DARK_MODE = "(prefers-color-scheme: dark)";

export function isEvening(dark: boolean, now = new Date()): boolean {
  const h = now.getHours();
  return dark || h >= 18 || h < 6;
}

export const isEveningHere = () => isEvening(window.matchMedia(DARK_MODE).matches);

/** Sent from the page's wrapper when its scene has changed the time. */
export const LOOK_TIME_EVENT = "inkwell-look-time";

/**
 * Sets the time of day on the page's wrapper before the first paint (the
 * server can't know the reader's clock or screen). Printed in the page by
 * page.tsx; LookScene (look-scene.tsx) takes over from there. Says what
 * isEvening does (page-looks.test.ts compares them).
 */
export const LOOK_TIME_SCRIPT =
  "(function(s){var w=s.parentNode;if(!w||!w.hasAttribute('data-look'))return;var h=new Date().getHours();w.setAttribute('data-time',matchMedia('" +
  DARK_MODE +
  "').matches||h>=18||h<6?'night':'day')})(document.currentScript)";
