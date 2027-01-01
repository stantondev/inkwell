"use client";

import { useEffect, useState } from "react";
import {
  appStore,
  basePlanFor,
  restorePurchases,
  STORE_NAME,
  storeTitle,
  buyThroughPlay,
  managePlaySubscription,
  playPlans,
  verifyPlayPurchase,
  type PlayInterval,
  type PlayLevel,
  type PlayPlans,
} from "@/lib/app-purchase";
import { LEVEL_INFO, MEMBERS_LINE, PLUS_POINTS } from "@/lib/plus-pitch";

/**
 * Plus inside the app. The stores require their own billing for
 * subscriptions bought in an app, so here Plus is bought through Google Play
 * (Android) or the App Store (iPhone), with the store's prices in the
 * person's currency. Plus bought on the website or in the other app still
 * counts; it's just managed where it was bought.
 *
 * Used by Settings → Billing and the onboarding "Choose your path" step when
 * the page is inside the app (`<body data-app>`).
 */

export interface AppPlusStatus {
  subscription_tier?: string;
  subscription_status?: string | null;
  subscription_expires_at?: string | null;
  founding_member_number?: number | null;
  plus_source?: string | null;
  plus_checkout?: string;
  google_play?: { available: boolean; account_id: string; base_plan?: string | null };
  app_store?: { account_id: string; plan?: string | null };
}

export function AppPlusPanel({
  status,
  onChanged,
  compact = false,
}: {
  status: AppPlusStatus | null;
  /** Called after Plus was granted (reload the status). */
  onChanged?: () => void;
  /** Onboarding: no list of features (the step already has one). */
  compact?: boolean;
}) {
  const [plans, setPlans] = useState<PlayPlans | null>(null);
  const [interval, setInterval] = useState<PlayInterval>("year");
  const [level, setLevel] = useState<PlayLevel>("member");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "error" | "info"; text: string } | null>(null);
  const [store, setStore] = useState<ReturnType<typeof appStore>>("google_play");
  useEffect(() => setStore(appStore()), []);
  const storeName = STORE_NAME[store];
  const ownSource = store === "app_store" ? "app_store" : "google_play";

  const source = status?.plus_source ?? null;
  // Free members, and anyone on a free trial, can subscribe.
  const canBuy =
    !!status && ((status.plus_checkout === "allowed" && status.subscription_tier !== "plus") || source === "trial");

  useEffect(() => {
    if (!canBuy) return;
    let alive = true;
    playPlans().then((p) => alive && setPlans(p));
    return () => {
      alive = false;
    };
  }, [canBuy]);

  if (!status) return null;

  if (source === "founding") {
    return (
      <Card>
        <h3 className="app-plus-title">✦ Founding Member #{status.founding_member_number}</h3>
        <p className="app-plus-text">You have Plus for as long as Inkwell runs. Thank you.</p>
      </Card>
    );
  }

  if (source === "google_play" || source === "app_store") {
    const own = source === ownSource;
    const plan = (source === "app_store" ? status.app_store?.plan : status.google_play?.base_plan)?.replace("-", ", ");
    const canceled = status.subscription_status === "canceled";
    const billedBy = STORE_NAME[source];
    return (
      <Card>
        <h3 className="app-plus-title">✦ Plus{plan ? ` · ${plan}` : ""}</h3>
        <p className="app-plus-text">
          {!own
            ? `Billed through ${billedBy}, from the Inkwell app on your ${source === "app_store" ? "iPhone" : "Android phone"}. Change or cancel it there.`
            : status.subscription_status === "past_due"
              ? `${storeTitle(source)} couldn't take the last payment. Update your payment method there to keep Plus.`
              : canceled
                ? `Canceled. You keep Plus until ${dateOf(status.subscription_expires_at)}.`
                : `Billed through ${billedBy}. Thank you for being a member.`}
        </p>
        {own && (
          <button type="button" className="app-plus-secondary" onClick={managePlaySubscription}>
            {canceled ? `Subscribe again in ${billedBy}` : `Manage in ${billedBy}`}
          </button>
        )}
      </Card>
    );
  }

  if (status.subscription_tier === "plus" && source !== "trial") {
    // Plus from the website (Square), a gift, or anything else.
    return (
      <Card>
        <h3 className="app-plus-title">✦ Plus</h3>
        <p className="app-plus-text">
          Your membership is billed through inkwell.social. To change or cancel it, open Settings → Billing on
          inkwell.social in a web browser.
        </p>
      </Card>
    );
  }

  if (!canBuy) {
    return (
      <Card>
        <h3 className="app-plus-title">Plus</h3>
        <p className="app-plus-text">
          Your membership needs attention on inkwell.social. Open Settings → Billing there in a web browser.
        </p>
      </Card>
    );
  }

  const price = (l: PlayLevel, i: PlayInterval) => plans?.plans.find((p) => p.basePlan === basePlanFor(l, i))?.price;
  const hasSupporter = !!price("supporter", "year") || !!price("supporter", "month");
  const hasMonthly = !!price("member", "month");
  const chosen = price(level, interval);

  async function subscribe() {
    const accountId = status?.app_store?.account_id ?? status?.google_play?.account_id;
    if (!accountId || !chosen) return;
    setBusy(true);
    setMessage(null);
    const result = await buyThroughPlay(basePlanFor(level, interval), accountId);
    if (result.status === "canceled") {
      setBusy(false);
      return;
    }
    if (result.status === "error") {
      setMessage({ tone: "error", text: result.message });
      setBusy(false);
      return;
    }
    setMessage({ tone: "info", text: "Payment received. Switching on Plus…" });
    const verified = await verifyPlayPurchase(result.purchaseToken);
    setBusy(false);
    if (verified.ok) {
      setMessage({ tone: "ok", text: "Welcome, member. Plus is on." });
      onChanged?.();
    } else {
      setMessage({ tone: verified.pending ? "info" : "error", text: verified.error });
    }
  }

  async function restore() {
    setBusy(true);
    setMessage({ tone: "info", text: `Asking ${storeName}…` });
    const r = await restorePurchases();
    setBusy(false);
    if (r.restored) {
      setMessage({ tone: "ok", text: "Welcome back. Plus is on." });
      onChanged?.();
    } else {
      setMessage({ tone: "error", text: r.error ?? "Nothing to restore." });
    }
  }

  return (
    <Card>
      <h3 className="app-plus-title">{status.subscription_status === "trialing" ? "Keep Plus after your trial" : "Become a member"}</h3>
      <p className="app-plus-text">{MEMBERS_LINE} Members get Plus.</p>
      {!compact && (
        <ul className="app-plus-points">
          {PLUS_POINTS.map((p) => (
            <li key={p.title}>
              <strong>{p.title}.</strong> {p.detail}
            </li>
          ))}
        </ul>
      )}

      {!plans ? (
        <p className="app-plus-text app-plus-muted">Asking {storeName} for prices…</p>
      ) : !plans.available ? (
        <p className="app-plus-text app-plus-muted">
          Plus can&rsquo;t be bought in the app just yet. {plans.error ? `(${plans.error})` : ""}
        </p>
      ) : (
        <>
          {hasMonthly && (
            <div className="membership-interval" role="radiogroup" aria-label="How often you pay">
              {(["year", "month"] as const).map((iv) => (
                <button
                  key={iv}
                  type="button"
                  role="radio"
                  aria-checked={interval === iv}
                  onClick={() => setInterval(iv)}
                  className={`membership-interval-option${interval === iv ? " is-on" : ""}`}
                >
                  {/* Both prices show from the start, or nobody knows monthly is an option. */}
                  {iv === "year" ? "Yearly" : "Monthly"}
                  {price(level, iv) ? ` · ${price(level, iv)}` : ""}
                </button>
              ))}
            </div>
          )}
          <div className="membership-levels" role="radiogroup" aria-label="How much you pay">
            {(hasSupporter ? (["member", "supporter"] as const) : (["member"] as const)).map((l) => (
              <button
                key={l}
                type="button"
                role="radio"
                aria-checked={level === l}
                onClick={() => setLevel(l)}
                className={`membership-level${level === l ? " is-on" : ""}`}
              >
                <span className="membership-level-top">
                  <span className="membership-level-name">{LEVEL_INFO[l].name}</span>
                  <span className="membership-level-price">
                    {price(l, interval) ?? "—"}
                    <span className="app-plus-per">{interval === "year" ? " / year" : " / month"}</span>
                  </span>
                </span>
                <span className="membership-level-note">{LEVEL_INFO[l].note}</span>
              </button>
            ))}
          </div>
          <button type="button" className="app-plus-buy" onClick={subscribe} disabled={busy || !chosen}>
            {busy ? `Waiting for ${storeName}…` : store === "app_store" ? "Subscribe" : "Subscribe with Google Play"}
          </button>
          <p className="app-plus-fine">
            {store === "app_store"
              ? `Inkwell Plus, ${LEVEL_INFO[level].name}, ${chosen ?? ""} ${interval === "year" ? "a year" : "a month"}. Paid through your Apple Account, renews automatically unless you turn it off at least 24 hours before the period ends. Manage or cancel it in your iPhone's Settings → your name → Subscriptions; you keep Plus until the end of the period you paid for.`
              : "Renews automatically. Cancel anytime in Google Play, and you keep Plus until the end of the period you paid for."}
          </p>
          {store === "app_store" && (
            <p className="app-plus-fine">
              <a href="/terms">Terms of Service</a> · <a href="/privacy">Privacy Policy</a> ·{" "}
              <button type="button" className="app-plus-link" onClick={restore} disabled={busy}>
                Restore purchases
              </button>
            </p>
          )}
        </>
      )}

      {message && <p className={`app-plus-message app-plus-message--${message.tone}`}>{message.text}</p>}
    </Card>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return <section className="app-plus">{children}</section>;
}

function dateOf(iso?: string | null) {
  if (!iso) return "the end of the period";
  return new Date(iso).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" });
}
