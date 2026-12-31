/**
 * Sets the time of day on the page's wrapper before the first paint (the
 * server can't know the reader's clock). Printed in the page by page.tsx;
 * LookScene (look-scene.tsx) takes over from there.
 */
export const LOOK_TIME_SCRIPT =
  "(function(s){var w=s.parentNode;if(!w||!w.hasAttribute('data-look'))return;var h=new Date().getHours();w.setAttribute('data-time',h>=18||h<6?'night':'day')})(document.currentScript)";
