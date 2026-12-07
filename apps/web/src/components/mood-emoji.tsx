// The "Emoji" mood theme: round, glossy, full-colour faces, the kind a 2006
// journal put beside "current mood:". Every mood gets one, because they're
// drawn from the same face descriptions as the ink drops (eyes, mouth, prop,
// tint) with the drop swapped for a yellow ball. Angry ones flush red, sick
// ones go green, cold ones blue, and worn-out ones lose their colour.
//
// 48×48 canvas, flat fills only (no ids or gradients), like the drops.

import type { FaceSpec, Tint } from "./mood-icon";
import { HATS, WORN, eyes, floating, mouth, worn, type Body, type Ink } from "./mood-drop";

const CX = 23, CY = 28.5, RIM = 18.5, FILL = 17.1;

const FACES: Record<Tint | "plain", Ink> = {
  plain: { rim: "#d18700", body: "#ffcf2e", glow: "#ffe58a", feat: "#5a3305", inner: "#5a3305", light: true, star: "#e8590c" },
  // Mustard, for the grumbling and the merely okay.
  yellow: { rim: "#9c7410", body: "#e3b53d", glow: "#f0cf73", feat: "#4a3208", inner: "#4a3208", light: true, star: "#c2410c" },
  red: { rim: "#b3341b", body: "#f4674a", glow: "#fb9a82", feat: "#4a1206", inner: "#4a1206", light: true, star: "#7a1c05" },
  green: { rim: "#6b8f1f", body: "#b4d455", glow: "#d0e88a", feat: "#2f3d0c", inner: "#2f3d0c", light: true, star: "#3f6212" },
  pale: { rim: "#a9a48c", body: "#ece7cf", glow: "#f7f4e6", feat: "#4b4634", inner: "#4b4634", light: true, star: "#a16207" },
  blue: { rim: "#4d84b8", body: "#a9d3f5", glow: "#cfe6fa", feat: "#1a2744", inner: "#1a2744", light: true, star: "#1d4ed8" },
};

// The drop's face, moved up onto the ball and drawn half as big again.
const HEAD: Body = {
  d: "",
  shine: "",
  face: [-1, -5.7],
  near: [1, 0],
  tip: [CX, CY - RIM + 1.6, 0],
  faceScale: 1.42,
  hatScale: 1.5,
};

/** Same parts as dropParts, so MoodIcon can animate either the same way. */
export function emojiParts(spec: FaceSpec) {
  const ink = FACES[spec.tint ?? "plain"];
  const isWorn = WORN.has(spec.acc);
  const fit = HATS.has(spec.acc)
    // Room for the hat.
    ? "translate(24 47.5) scale(.8) translate(-24 -47.5)"
    // Flopped moods (tired, bored, full) sag a little.
    : spec.pose === "puddle"
      ? "translate(24 47.5) scale(1.07 .88) translate(-24 -47.5)"
      : undefined;
  const face = `translate(${HEAD.face[0]} ${HEAD.face[1]}) translate(24 34) scale(${HEAD.faceScale}) translate(-24 -34)`;
  return {
    fit,
    body: (
      <>
        <circle cx={CX} cy={CY} r={RIM} fill={ink.rim} />
        <circle cx={CX} cy={CY} r={FILL} fill={ink.body} />
        {/* Shade under the chin, shine on the forehead: the glossy-button look. */}
        <path d="M6.37 32.5A17.1 17.1 0 0 0 39.63 32.5A20 11 0 0 1 6.37 32.5z" fill={ink.rim} opacity={0.32} />
        <ellipse cx={CX} cy={18.9} rx={11.6} ry={6.1} fill={ink.glow} opacity={0.85} />
        <ellipse cx={CX - 1.5} cy={16.6} rx={7.4} ry={3.1} fill="#ffffff" opacity={0.55} />
      </>
    ),
    face: (
      <g transform={face}>
        {spec.blush && (
          <>
            <ellipse cx={14.4} cy={36} rx={2.5} ry={1.6} fill="#ff8fa3" opacity={0.85} />
            <ellipse cx={33.6} cy={36} rx={2.5} ry={1.6} fill="#ff8fa3" opacity={0.85} />
          </>
        )}
        {mouth(spec.mouth, ink)}
      </g>
    ),
    eyes: <g transform={face}>{eyes(spec.eyes, ink)}</g>,
    worn: isWorn ? worn(spec.acc, HEAD, ink) : null,
    acc: isWorn ? null : floating(spec.acc, HEAD),
  };
}
