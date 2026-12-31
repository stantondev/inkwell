# Where the Looks' pictures come from

The scenes in `apps/web/public/looks/` are modelled in code and rendered here,
once, on a developer's machine. Nothing in this folder runs on the site.

- `scenes/*.js`: one file per scene, for day and `night`. `kit.js` has the shapes and
  materials, `stage.js` the camera, light and path tracer.
- `flat.js`: the three drawn on a canvas instead (Home computer, Photocopied zine,
  Star atlas), the desktop icons, and the torn-paper outlines pasted into `looks.css`.

To render again: copy the folder somewhere outside the project, `npm i`, then
`node --experimental-websocket rig.mjs catalog 120 day,night .8`
(needs Chrome; one at a time, or the graphics card gives up and returns black), then
`post.py` to clean, resize to 936 × 720 and save as WebP (change its paths first).
Bump `LOOKS_ART_VERSION` in `apps/web/src/lib/page-looks.ts` and the `?v=` in `looks.css`.

Never put anyone's name in a picture. The Card catalog's drawers and card are left
blank and lettered by the page (`looks/drawer-labels.tsx`).
