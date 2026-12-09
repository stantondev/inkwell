"use client";

import { postToApp } from "./native-app";

/**
 * Plus bought inside the Inkwell app, for pages shown in it. The stores
 * require their own billing for subscriptions bought in an app: the Android
 * app sells Plus through Google Play, the iPhone app through the App Store.
 * The app does the purchase (apps/mobile/src/billing.ts); the page sends
 * what the store gave it to the server with the session, which checks it and
 * grants Plus (apps/api/lib/inkwell/billing/google_play.ex, app_store.ex).
 *
 * The messages are still called play-* (Android came first, and the live
 * Android app knows them by that name); the iPhone app answers the same
 * messages with the App Store.
 */

export type PlayPlan = { basePlan: string; price: string };
export type PlayPlans = { available: boolean; plans: PlayPlan[]; error?: string };

/** purchaseToken: Google's purchase token, or the App Store's signed transaction. */
export type PlayPurchase =
  | { status: "purchased" | "restore"; purchaseToken: string; productId: string }
  | { status: "canceled" }
  | { status: "error"; message: string };

export type PlayLevel = "member" | "supporter";
export type PlayInterval = "year" | "month";

export type AppStoreKind = "google_play" | "app_store";

/** Which store this app buys through: the App Store in the iPhone app, else Google Play. */
export function appStore(): AppStoreKind {
  return typeof document !== "undefined" && document.body?.dataset.app === "ios" ? "app_store" : "google_play";
}

export const STORE_NAME: Record<AppStoreKind, string> = { google_play: "Google Play", app_store: "the App Store" };

/** Capitalised, for the start of a sentence or a button. */
export const storeTitle = (s: AppStoreKind) => (s === "app_store" ? "The App Store" : "Google Play");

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

/** Plus plans with the store's prices for this person. */
export async function playPlans(): Promise<PlayPlans> {
  const answer = waitFor<PlayPlans>("inkwell-app-plans", 15_000);
  if (!postToApp({ type: "play-plans" })) return { available: false, plans: [] };
  return (await answer) ?? { available: false, plans: [], error: `${storeTitle(appStore())} didn't answer.` };
}

/** Open the store's purchase sheet; resolves when the person finishes or backs out. */
export async function buyThroughPlay(basePlan: string, accountId: string): Promise<PlayPurchase> {
  // No timeout worth having: the sheet stays open as long as they like.
  const answer = waitFor<PlayPurchase>("inkwell-app-purchase", 30 * 60_000, (d) => d?.status !== "restore");
  if (!postToApp({ type: "play-buy", basePlan, accountId }))
    return { status: "error", message: "Open Inkwell's app to buy Plus there." };
  return (await answer) ?? { status: "canceled" };
}

export type VerifyResult = { ok: true } | { ok: false; pending?: boolean; error: string };

/** Have the server check the purchase with the store and grant Plus, then let the app finish it. */
export async function verifyPlayPurchase(purchaseToken: string): Promise<VerifyResult> {
  const apple = appStore() === "app_store";
  try {
    const res = await fetch(apple ? "/api/billing/app-store" : "/api/billing/google-play", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(apple ? { signed_transaction: purchaseToken } : { purchase_token: purchaseToken }),
    });
    const body = await res.json().catch(() => ({}));
    if (res.ok && body.ok) {
      postToApp({ type: "play-confirmed", purchaseToken });
      return { ok: true };
    }
    if (res.status === 202) return { ok: false, pending: true, error: body.error ?? "The store is still processing the payment." };
    return { ok: false, error: body.error ?? "Couldn't confirm the purchase." };
  } catch {
    return { ok: false, error: "Couldn't reach Inkwell. Your purchase is safe; it will finish next time you open the app." };
  }
}

/**
 * Ask the app for subscriptions the store already holds for this person
 * (a new phone, or the app reinstalled) and check each with the server.
 * The apps answer with "restore" purchases (app-bridge.tsx verifies those
 * too); this waits for the answer itself so the page can say what happened.
 */
export async function restorePurchases(): Promise<{ restored: boolean; error?: string }> {
  const found: string[] = [];
  const onPurchase = (e: Event) => {
    const d = (e as CustomEvent<PlayPurchase>).detail;
    if (d?.status === "restore") found.push(d.purchaseToken);
  };
  window.addEventListener("inkwell-app-purchase", onPurchase);
  const done = waitFor<{ count: number }>("inkwell-app-restored", 20_000);
  if (!postToApp({ type: "play-restore" })) {
    window.removeEventListener("inkwell-app-purchase", onPurchase);
    return { restored: false, error: "Open Inkwell's app to restore purchases." };
  }
  await done;
  window.removeEventListener("inkwell-app-purchase", onPurchase);
  if (found.length === 0) return { restored: false, error: `${storeTitle(appStore())} has no Inkwell Plus for this account.` };
  for (const token of found) {
    const r = await verifyPlayPurchase(token);
    if (r.ok) return { restored: true };
  }
  return { restored: false, error: "That purchase belongs to another Inkwell account, or has ended." };
}

export function managePlaySubscription() {
  postToApp({ type: "play-manage" });
}
