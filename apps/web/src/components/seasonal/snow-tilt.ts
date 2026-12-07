"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * The snow globe: on a phone the snow falls toward whichever way is down,
 * and a good shake brings a flurry.
 *
 * Android gives a page the phone's tilt without asking. iPhones only do after
 * a tap and an "allow motion" prompt, on every fresh visit, so there the
 * asking happens from the advent calendar's "Shake the snow globe" button
 * (`askForTilt`) and nowhere else.
 */

const ALLOWED_EVENT = "inkwell-snow-tilt-allowed";

type Answer = "granted" | "denied" | "default";
interface Asker {
  requestPermission?: () => Promise<Answer>;
}

let tiltSeen = false;

function askers(): Asker[] {
  if (typeof window === "undefined") return [];
  const w = window as unknown as { DeviceOrientationEvent?: Asker; DeviceMotionEvent?: Asker };
  return [w.DeviceOrientationEvent, w.DeviceMotionEvent].filter(
    (a): a is Asker => !!a && typeof a.requestPermission === "function",
  );
}

function touchDevice(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
}

async function request(): Promise<boolean> {
  const list = askers();
  if (list.length === 0) return false;
  try {
    // Both at once, so both are inside the tap that allows them.
    const answers = await Promise.all(list.map((a) => a.requestPermission!()));
    return answers[0] === "granted";
  } catch {
    return false;
  }
}

/**
 * Call from a tap. Asks an iPhone for motion access (other phones need no
 * asking). True when the snow follows, or is about to follow, the phone.
 */
export async function askForTilt(): Promise<boolean> {
  if (!touchDevice()) return false;
  if (askers().length === 0) return tiltSeen;
  const ok = await request();
  if (ok) window.dispatchEvent(new Event(ALLOWED_EVENT));
  return ok;
}

/** Which way is down on the screen, from the phone's tilt. Null when it lies flat. */
export function screenDown(beta: number, gamma: number, screenAngle: number): { x: number; y: number } | null {
  const b = (beta * Math.PI) / 180;
  const g = (gamma * Math.PI) / 180;
  // Down, in the phone's own portrait frame (x to its right, y to its bottom).
  const px = Math.cos(b) * Math.sin(g);
  const py = Math.sin(b);
  if (Math.hypot(px, py) < 0.25) return null;
  // Then in the page's frame, when the page has turned with the phone.
  const a = (screenAngle * Math.PI) / 180;
  return { x: px * Math.cos(a) + py * Math.sin(a), y: -px * Math.sin(a) + py * Math.cos(a) };
}

function screenAngle(): number {
  const o = window.screen?.orientation;
  if (o && typeof o.angle === "number") return o.angle;
  const legacy = (window as unknown as { orientation?: number }).orientation;
  return typeof legacy === "number" ? legacy : 0;
}

const SHAKE_FORCE = 22; // m/s², well past walking or a bumpy bus
const SHAKE_JOLTS = 3;
const SHAKE_WINDOW = 900; // ms
const SHAKE_REST = 12000; // ms between flurries

/**
 * Turns `globe` so that its own "down" is the real one, and calls `onShake`
 * when the phone is shaken. Returns whether the snow is following the phone.
 */
export function useSnowTilt(globe: RefObject<HTMLElement | null>, enabled: boolean, onShake: () => void): boolean {
  const [live, setLive] = useState(false);

  useEffect(() => {
    if (!enabled || !touchDevice()) return;
    let listening = false;
    let down: { x: number; y: number } | null = null;
    let frame = 0;
    let jolts: number[] = [];
    let lastShake = 0;

    const draw = () => {
      frame = 0;
      if (globe.current && down) globe.current.style.rotate = `${Math.atan2(-down.x, down.y)}rad`;
    };

    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.beta == null || e.gamma == null) return;
      if (!tiltSeen) tiltSeen = true;
      setLive(true);
      const d = screenDown(e.beta, e.gamma, screenAngle());
      if (!d) return; // lying flat: the snow keeps the way it was going
      // Ease toward it, so a trembling hand doesn't shiver the whole sky.
      down = down ? { x: down.x + (d.x - down.x) * 0.15, y: down.y + (d.y - down.y) * 0.15 } : d;
      if (!frame) frame = requestAnimationFrame(draw);
    };

    const onMotion = (e: DeviceMotionEvent) => {
      const a = e.acceleration;
      let force: number;
      if (a && a.x != null && a.y != null && a.z != null) {
        force = Math.hypot(a.x, a.y, a.z);
      } else {
        const g = e.accelerationIncludingGravity;
        if (!g || g.x == null || g.y == null || g.z == null) return;
        force = Math.abs(Math.hypot(g.x, g.y, g.z) - 9.81);
      }
      if (force < SHAKE_FORCE) return;
      const now = Date.now();
      if (now - lastShake < SHAKE_REST) return;
      if (jolts.length && now - jolts[jolts.length - 1] < 80) return; // the same jolt
      jolts = jolts.filter((t) => now - t < SHAKE_WINDOW);
      jolts.push(now);
      if (jolts.length >= SHAKE_JOLTS) {
        jolts = [];
        lastShake = now;
        onShake();
      }
    };

    let gone = false;
    const listen = () => {
      if (listening || gone) return;
      listening = true;
      window.addEventListener("deviceorientation", onTilt);
      window.addEventListener("devicemotion", onMotion);
    };

    if (askers().length === 0) {
      listen();
    } else {
      // An iPhone that already said yes on this visit answers without asking;
      // otherwise this fails quietly and the snow globe button asks.
      request().then((ok) => ok && listen());
      window.addEventListener(ALLOWED_EVENT, listen);
    }

    return () => {
      gone = true;
      window.removeEventListener(ALLOWED_EVENT, listen);
      window.removeEventListener("deviceorientation", onTilt);
      window.removeEventListener("devicemotion", onMotion);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [globe, enabled, onShake]);

  return live;
}
