"use client";

import { postToApp } from "./native-app";

/**
 * Plus through Google Play, for pages shown inside the Android app.
 * The app does the purchase (apps/mobile/src/billing.ts); the page sends the
 * purchase token to the server with the session, which checks it with Google
 * and grants Plus (apps/api/lib/inkwell/billing/google_play.ex).
 */

export type PlayPlan = { basePlan: string; price: string };
export type PlayPlans = { available: boolean; plans: PlayPlan[]; error?: string };

export type PlayPurchase =
  | { status: "purchased" | "restore"; purchaseToken: string; productId: string }
  | { status: "canceled" }
  | { status: "error"; message: string };

export type PlayLevel = "member" | "supporter";
export type PlayInterval = "year" | "month";

export const basePlanFor = (level: PlayLevel, interval: PlayInterval) =>
  `${level}-${interval === "year" ? "yearly" : "monthly"}`;

function waitFor<T>(event: string, ms: number, match?: (d: T) => boolean): Promise<T | null> {
  return new Promise((resolve) => {
    const done = (value: T | null) => {
      window.removeEventListener(event, on);
      clearTimeout(timer);
      resolve(value);
    };
    const on = (e: Event) => {
      const detail = (e as CustomEvent<T>).detail;
      if (!match || match(detail)) done(detail);
    };
    const timer = setTimeout(() => done(null), ms);
    window.addEventListener(event, on);
  });
}

/** Plus plans with Google's prices for this person. */
export async function playPlans(): Promise<PlayPlans> {
  const answer = waitFor<PlayPlans>("inkwell-app-plans", 15_000);
  if (!postToApp({ type: "play-plans" })) return { available: false, plans: [] };
  return (await answer) ?? { available: false, plans: [], error: "Google Play didn't answer." };
}

/** Open Google Play's purchase sheet; resolves when the person finishes or backs out. */
export async function buyThroughPlay(basePlan: string, accountId: string): Promise<PlayPurchase> {
  // No timeout worth having: the sheet stays open as long as they like.
  const answer = waitFor<PlayPurchase>("inkwell-app-purchase", 30 * 60_000, (d) => d?.status !== "restore");
  if (!postToApp({ type: "play-buy", basePlan, accountId })) return { status: "error", message: "Open Inkwell's app to buy through Google Play." };
  return (await answer) ?? { status: "canceled" };
}

export type VerifyResult = { ok: true } | { ok: false; pending?: boolean; error: string };

/** Have the server check the purchase with Google and grant Plus, then let the app finish it. */
export async function verifyPlayPurchase(purchaseToken: string): Promise<VerifyResult> {
  try {
    const res = await fetch("/api/billing/google-play", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ purchase_token: purchaseToken }),
    });
    const body = await res.json().catch(() => ({}));
    if (res.ok && body.ok) {
      postToApp({ type: "play-confirmed", purchaseToken });
      return { ok: true };
    }
    if (res.status === 202) return { ok: false, pending: true, error: body.error ?? "Google Play is still processing the payment." };
    return { ok: false, error: body.error ?? "Couldn't confirm the purchase." };
  } catch {
    return { ok: false, error: "Couldn't reach Inkwell. Your purchase is safe; it will finish next time you open the app." };
  }
}

export function managePlaySubscription() {
  postToApp({ type: "play-manage" });
}
