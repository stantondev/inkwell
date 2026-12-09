import {
  endConnection,
  getPendingTransactionsIOS,
  showManageSubscriptionsIOS,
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
 * Plus through the phone's store: Google Play Billing on Android, the App
 * Store (StoreKit 2) on iPhones. The page inside the app asks for plans and
 * starts purchases (apps/web/src/lib/app-purchase.ts); what the store hands
 * back (Google's purchase token, or Apple's signed transaction) goes back to
 * the page, which has the server check it and grant Plus
 * (apps/api/lib/inkwell/billing/google_play.ex, app_store.ex). Only after the
 * server confirms does the app finish the purchase.
 */

export const PRODUCT_ID = "inkwell_plus";
export const PACKAGE = "social.inkwell.app";
export const BASE_PLANS = ["member-monthly", "member-yearly", "supporter-monthly", "supporter-yearly"] as const;

export type Plan = { basePlan: string; price: string; offerToken: string };

const IOS = Platform.OS === "ios";

/** App Store product ids, one per plan (Inkwell.Billing.AppStore). */
export const IOS_PRODUCTS: Record<string, string> = Object.fromEntries(
  BASE_PLANS.map((p) => [p, `social.inkwell.plus.${p.replace("-", "_")}`]),
);
const isOurProduct = (id: string | undefined | null) =>
  !!id && (id === PRODUCT_ID || Object.values(IOS_PRODUCTS).includes(id));

export type PurchaseReply =
  | { status: "purchased" | "restore"; purchaseToken: string; productId: string }
  | { status: "canceled" }
  | { status: "error"; message: string };

let connected: Promise<boolean> | null = null;

function connect(): Promise<boolean> {
  if (Platform.OS !== "android" && Platform.OS !== "ios") return Promise.resolve(false);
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

const STORE = IOS ? "The App Store" : "Google Play";

/** Plus plans with the store's prices for this person (their currency, taxes). */
export async function plans(): Promise<{ available: boolean; plans: Plan[]; error?: string }> {
  if (!(await connect())) return { available: false, plans: [], error: `${STORE} isn't available on this phone.` };
  if (IOS) return iosPlans();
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

async function iosPlans(): Promise<{ available: boolean; plans: Plan[]; error?: string }> {
  try {
    const products = await fetchProducts({ skus: Object.values(IOS_PRODUCTS), type: "subs" });
    const found: Plan[] = [];
    for (const basePlan of BASE_PLANS) {
      const product = (products ?? []).find((p) => p.id === IOS_PRODUCTS[basePlan]);
      if (product) found.push({ basePlan, price: product.displayPrice, offerToken: "" });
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
    if (!isOurProduct(p.productId) || !p.purchaseToken) return;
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
 * user id (Google's obfuscatedAccountId, Apple's appAccountToken): the store
 * signs it into the purchase and the server checks it, so a purchase can
 * only ever become Plus for the account that made it.
 */
export async function buy(basePlan: string, accountId: string): Promise<PurchaseReply> {
  if (!(await connect())) return { status: "error", message: `${STORE} isn't available on this phone.` };
  if (IOS) return iosBuy(basePlan, accountId);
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

async function iosBuy(basePlan: string, accountId: string): Promise<PurchaseReply> {
  const sku = IOS_PRODUCTS[basePlan];
  if (!sku) return { status: "error", message: "That plan isn't available in the App Store yet." };
  listen();
  if (pending) pending({ status: "canceled" });
  const result = new Promise<PurchaseReply>((resolve) => {
    pending = resolve;
  });
  try {
    await requestPurchase({ type: "subs", request: { apple: { sku, appAccountToken: accountId } } });
  } catch (e) {
    const done = pending;
    pending = null;
    done?.({ status: "error", message: messageOf(e) });
  }
  return result;
}

/** Purchases the store still holds unfinished (e.g. the app closed mid-way). */
export async function unfinished(): Promise<PurchaseReply[]> {
  if (!(await connect())) return [];
  if (IOS) {
    try {
      const list = await getPendingTransactionsIOS();
      return (list ?? [])
        .filter((p) => isOurProduct(p.productId) && p.purchaseToken)
        .map((p) => ({ status: "restore" as const, purchaseToken: p.purchaseToken!, productId: p.productId }));
    } catch {
      return [];
    }
  }
  try {
    const owned = await getAvailablePurchases();
    return (owned ?? [])
      .filter((p) => p.productId === PRODUCT_ID && p.purchaseToken && (p as { isAcknowledgedAndroid?: boolean | null }).isAcknowledgedAndroid === false)
      .map((p) => ({ status: "restore" as const, purchaseToken: p.purchaseToken!, productId: p.productId }));
  } catch {
    return [];
  }
}

/**
 * Every Plus subscription the store holds for whoever is signed in to it
 * (Restore purchases: a new phone, or the app reinstalled).
 */
export async function restore(): Promise<PurchaseReply[]> {
  if (!(await connect())) return [];
  try {
    const owned = await getAvailablePurchases();
    return (owned ?? [])
      .filter((p) => isOurProduct(p.productId) && p.purchaseToken)
      .map((p) => ({ status: "restore" as const, purchaseToken: p.purchaseToken!, productId: p.productId }));
  } catch {
    return [];
  }
}

/** The server has granted Plus: finish the purchase so the store keeps it. */
export async function confirm(purchaseToken: string) {
  if (!(await connect())) return;
  try {
    // On iPhones an unfinished transaction is in the pending list.
    const pendingList = IOS ? await getPendingTransactionsIOS().catch(() => []) : [];
    let p: Purchase | undefined = (pendingList ?? []).find((x) => x.purchaseToken === purchaseToken);
    if (!p) {
      const owned = await getAvailablePurchases();
      p = (owned ?? []).find((x) => x.purchaseToken === purchaseToken);
    }
    if (p) await finishTransaction({ purchase: p, isConsumable: false });
  } catch {
    /* the server acknowledged it already */
  }
}

/** The store's own page for changing or canceling the subscription. */
export function manage() {
  if (IOS) {
    showManageSubscriptionsIOS().catch(() => Linking.openURL("https://apps.apple.com/account/subscriptions").catch(() => {}));
    return;
  }
  Linking.openURL(`https://play.google.com/store/account/subscriptions?sku=${PRODUCT_ID}&package=${PACKAGE}`).catch(() => {});
}

export function disconnect() {
  if (connected) endConnection().catch(() => {});
  connected = null;
}

function messageOf(e: unknown): string {
  return e instanceof Error ? e.message : typeof e === "string" ? e : `Something went wrong with ${STORE}.`;
}
