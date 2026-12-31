# Where the Looks' pictures come from

The scenes in `apps/web/public/looks/` are modelled in code and rendered here,
once, on a developer's machine. Nothing in this folder runs on the site.

- `scenes/*.js`: one file per scene, for day and `night`. `kit.js` has the shapes and
  materials, `stage.js` the camera, light and path tracer.
- `flat.js`: the three drawn on a canvas instead (Home computer, Photocopied zine,
  Star atlas), the desktop icons, and the torn-paper outlines pasted into `looks.css`.

Each scene is rendered **wide**, for computers, and the phone's picture is the
middle of it: change something there and `post.py` cuts a new one (`PHONE=`), so
the two can't drift apart. `X=left,right`
says how much more of the room to show, in widths of the phone's picture: the
same numbers as `SCENE_SIDES` in `apps/web/src/lib/page-looks.ts`. A scene is
told `wide`, and furnishes its sides only then.

To render again: copy the folder somewhere outside the project, `npm i`, then with
Node 22 (needs Chrome; one at a time, or the graphics card gives up and returns black)

    X=.5,.5 OUT=dr  node rig.mjs kitchen 20 day .6          # a draft, seconds
    X=.5,.5 OUT=fin node rig.mjs kitchen 72 day,night .85   # the real thing, a minute or two each
    PHONE=kitchen python3 post.py fin <the site's public/looks> kitchen

Fresh page is `X=.62,.38`. The drawn three come from `flat.html` (serve the folder and
open it in Chrome; `window.__done` holds the pictures), saved as `dr/<name>-<time>.png`
for `post.py`. The zine's safety pin is a scene of its own, `scenes/pin.js`: `pin.png` is
its day render, cut out by its night one.
Bump `LOOKS_ART_VERSION` in `apps/web/src/lib/page-looks.ts` and the `?v=` in `looks.css`.

Everything must look as it would in real life: things rest or lean on something,
and nothing passes through anything else. Check every contact point in a draft.
`lemons.py` drops the lemons into the bowl and prints where they came to rest.

Never put anyone's name in a picture. The Card catalog's drawers and card are left
blank and lettered by the page (`looks/drawer-labels.tsx`).
