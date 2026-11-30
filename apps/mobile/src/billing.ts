import {
  endConnection,
  fetchProducts,
  finishTransaction,
  getAvailablePurchases,
  initConnection,
  purchaseErrorListener,
  purchaseUpdatedListener,
  requestPurchase,
  type Purchase,
} from "expo-iap";
import { Linking, Platform } from "react-native";

/**
 * Plus through Google Play Billing. The page inside the app asks for plans
 * and starts purchases (apps/web/src/lib/app-purchase.ts); the purchase token
 * goes back to the page, which has the server check it with Google and grant
 * Plus (apps/api/lib/inkwell/billing/google_play.ex). Only after the server
 * confirms does the app finish (acknowledge) the purchase; the server also
 * acknowledges, so a purchase is never left to be refunded.
 */

export const PRODUCT_ID = "inkwell_plus";
export const PACKAGE = "social.inkwell.app";
export const BASE_PLANS = ["member-monthly", "member-yearly", "supporter-monthly", "supporter-yearly"] as const;

export type Plan = { basePlan: string; price: string; offerToken: string };

export type PurchaseReply =
  | { status: "purchased" | "restore"; purchaseToken: string; productId: string }
  | { status: "canceled" }
  | { status: "error"; message: string };

let connected: Promise<boolean> | null = null;

function connect(): Promise<boolean> {
  if (Platform.OS !== "android") return Promise.resolve(false);
  if (!connected) {
    connected = initConnection()
      .then(() => true)
      .catch(() => {
        connected = null;
        return false;
      });
  }
  return connected;
}

/** Plus plans with Google's prices for this person (their currency, taxes). */
export async function plans(): Promise<{ available: boolean; plans: Plan[]; error?: string }> {
  if (!(await connect())) return { available: false, plans: [], error: "Google Play isn't available on this phone." };
  try {
    const products = await fetchProducts({ skus: [PRODUCT_ID], type: "subs" });
    const product = (products ?? []).find((p) => p.id === PRODUCT_ID);
    const offers = (product && "subscriptionOffers" in product ? product.subscriptionOffers : null) ?? [];
    const found: Plan[] = [];
    for (const basePlan of BASE_PLANS) {
      // The base plan's own offer (no extra promotion attached).
      const offer =
        offers.find((o) => o.basePlanIdAndroid === basePlan && (o.id === basePlan || !o.offerTagsAndroid?.length)) ??
        offers.find((o) => o.basePlanIdAndroid === basePlan);
      if (offer?.offerTokenAndroid) found.push({ basePlan, price: offer.displayPrice, offerToken: offer.offerTokenAndroid });
    }
    return { available: found.length > 0, plans: found };
  } catch (e) {
    return { available: false, plans: [], error: messageOf(e) };
  }
}

let pending: ((r: PurchaseReply) => void) | null = null;
let listening = false;

function listen() {
  if (listening) return;
  listening = true;
  purchaseUpdatedListener((p: Purchase) => {
    if (p.productId !== PRODUCT_ID || !p.purchaseToken) return;
    const done = pending;
    pending = null;
    done?.({ status: "purchased", purchaseToken: p.purchaseToken, productId: p.productId });
  });
  purchaseErrorListener((e) => {
    const done = pending;
    pending = null;
    if (!done) return;
    const code = String((e as { code?: string }).code ?? "");
    if (/cancel/i.test(code)) done({ status: "canceled" });
    else done({ status: "error", message: e.message || "The purchase didn't go through." });
  });
}

/**
 * Start a Plus purchase for `basePlan`. `accountId` is the member's Inkwell
 * user id: Google stores it with the purchase and the server checks it, so
 * a purchase can only ever become Plus for the account that made it.
 */
export async function buy(basePlan: string, accountId: string): Promise<PurchaseReply> {
  if (!(await connect())) return { status: "error", message: "Google Play isn't available on this phone." };
  const { plans: list, error } = await plans();
  const plan = list.find((p) => p.basePlan === basePlan);
  if (!plan) return { status: "error", message: error ?? "That plan isn't available in Google Play yet." };
  listen();
  if (pending) pending({ status: "canceled" });
  const result = new Promise<PurchaseReply>((resolve) => {
    pending = resolve;
  });
  try {
    await requestPurchase({
      type: "subs",
      request: {
        google: {
          skus: [PRODUCT_ID],
          subscriptionOffers: [{ sku: PRODUCT_ID, offerToken: plan.offerToken }],
          obfuscatedAccountId: accountId,
        },
      },
    });
  } catch (e) {
    const done = pending;
    pending = null;
    done?.({ status: "error", message: messageOf(e) });
  }
  return result;
}

/** Purchases Google still holds unfinished (e.g. the app closed mid-way). */
export async function unfinished(): Promise<PurchaseReply[]> {
  if (!(await connect())) return [];
  try {
    const owned = await getAvailablePurchases();
    return (owned ?? [])
      .filter((p) => p.productId === PRODUCT_ID && p.purchaseToken && (p as { isAcknowledgedAndroid?: boolean | null }).isAcknowledgedAndroid === false)
      .map((p) => ({ status: "restore" as const, purchaseToken: p.purchaseToken!, productId: p.productId }));
  } catch {
    return [];
  }
}

/** The server has granted Plus: finish the purchase so Google keeps it. */
export async function confirm(purchaseToken: string) {
  if (!(await connect())) return;
  try {
    const owned = await getAvailablePurchases();
    const p = (owned ?? []).find((x) => x.purchaseToken === purchaseToken);
    if (p) await finishTransaction({ purchase: p, isConsumable: false });
  } catch {
    /* the server acknowledged it already */
  }
}

/** Google Play's own page for changing or canceling the subscription. */
export function manage() {
  Linking.openURL(`https://play.google.com/store/account/subscriptions?sku=${PRODUCT_ID}&package=${PACKAGE}`).catch(() => {});
}

export function disconnect() {
  if (connected) endConnection().catch(() => {});
  connected = null;
}

function messageOf(e: unknown): string {
  return e instanceof Error ? e.message : typeof e === "string" ? e : "Something went wrong with Google Play.";
}
