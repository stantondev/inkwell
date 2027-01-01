"use client";

/**
 * "Keep the lamps lit": the one place setup asks about membership. Every way
 * to join is a row in one list with its price on it (`setupPlans`): free,
 * monthly, yearly, and Founding while seats remain. Nothing with a price may
 * sit behind a switch or another choice. Supporter (twice the price) is a
 * tick under monthly or yearly; the free trial is a link beside the button.
 * The checkout calls, the return from Square and the wait for
 * the payment to register are the same ones the earlier wizard used; only
 * the frame around them changed.
 *
 * The API sends people back to `/welcome?checkout=success|canceled&type=…`,
 * which the page turns into the `checkout` prop here.
 */

import { useCallback, useEffect, useState } from "react";
import {
  LEVEL_INFO,
  PLUS_POINTS,
  billsLine,
  foundingPriceNote,
  plusChoice,
  plusPriceLabel,
  plusPricesFrom,
  setupPlanOnOffer,
  setupPlans,
  type FoundingStatus,
  type PlusInterval,
  type PlusLevel,
  type PlusPrices,
  type SetupPlan,
} from "@/lib/plus-pitch";
import { AppPlusPanel, type AppPlusStatus } from "@/components/app-plus-panel";
import styles from "./welcome.module.css";

export interface CheckoutReturn {
  state: "success" | "canceled";
  type: string | null;
}

type Tier = "free" | "plus" | "founding";

export function MembershipStep({
  appMode,
  initialTier,
  currentTier: startingTier,
  checkout,
  beforeCheckout,
  onBack,
  onDone,
  head,
}: {
  appMode: boolean;
  initialTier: Tier;
  currentTier: string;
  checkout: CheckoutReturn | null;
  /** Saves what setup has gathered so far; checkout leaves the page. */
  beforeCheckout: () => Promise<boolean>;
  onBack: () => void;
  onDone: () => void;
  head: React.ReactNode;
}) {
  // Someone who pressed "become a member" on the home page starts on yearly.
  const [wanted, setWanted] = useState<SetupPlan>(initialTier === "plus" ? "year" : initialTier);
  const [plusLevel, setPlusLevel] = useState<PlusLevel>("member");
  const [billingInfo, setBillingInfo] = useState<{
    trialEligible: boolean;
    trialDays: number;
    prices: PlusPrices;
    founding: FoundingStatus | null;
    foundingNumber: number | null;
  }>({ trialEligible: false, trialDays: 14, prices: plusPricesFrom(null), founding: null, foundingNumber: null });
  // Inkwell's monthly bills and how much members cover, said beside the ask.
  const [bills, setBills] = useState<{ cost: number; covered: number } | null>(null);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutReturned, setCheckoutReturned] = useState<"success" | "canceled" | null>(checkout?.state ?? null);
  const checkoutType = checkout?.type ?? null;
  const [activating, setActivating] = useState(checkout?.state === "success" && !!checkout?.type);
  const [currentTier, setCurrentTier] = useState<string>(startingTier);
  const [error, setError] = useState("");

  useEffect(() => {
    if (appMode) return;
    fetch("/api/transparency")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const t = d?.data;
        if (t && typeof t.monthly_cost_cents === "number" && typeof t.monthly_revenue_cents === "number") {
          setBills({ cost: t.monthly_cost_cents, covered: t.monthly_revenue_cents });
        }
      })
      .catch(() => {});

    fetch("/api/billing/status")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const b = d?.data;
        if (!b) return;
        setBillingInfo({
          trialEligible: !!b.trial_eligible,
          trialDays: b.trial_days ?? 14,
          prices: plusPricesFrom(b),
          founding: b.founding ?? null,
          foundingNumber: b.founding_member_number ?? null,
        });
      })
      .catch(() => {});
  }, [appMode]);

  // Back from a paid checkout: wait for the payment to register.
  useEffect(() => {
    if (checkout?.state !== "success" || !checkoutType) return;
    let attempts = 0;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;

    const poll = async () => {
      attempts++;
      try {
        if (checkoutType === "founding" || checkoutType === "plus") {
          await fetch("/api/billing/sync", { method: "POST" }).catch(() => {});
        }
        const res = await fetch("/api/session");
        if (res.ok) {
          const data = await res.json();
          const user = data?.data;
          if (stopped) return;
          if (checkoutType === "plus" && user?.subscription_tier === "plus") {
            setCurrentTier("plus");
            setActivating(false);
            setCheckoutReturned(null);
            return;
          }
          if (checkoutType === "founding" && user?.founding_member_number) {
            setCurrentTier("plus");
            setBillingInfo((b) => ({ ...b, foundingNumber: user.founding_member_number, trialEligible: false }));
            setActivating(false);
            setCheckoutReturned(null);
            return;
          }
        }
      } catch { /* try again */ }
      if (stopped) return;

      if (attempts < 3) {
        timer = setTimeout(poll, 2000);
      } else {
        // Give up waiting but show success anyway: the webhook will catch up.
        if (checkoutType === "plus" || checkoutType === "founding") {
          setCurrentTier("plus");
        }
        setActivating(false);
        setCheckoutReturned(null);
      }
    };

    timer = setTimeout(poll, 1500);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [checkout?.state, checkoutType]);

  const plans = setupPlans(billingInfo.prices, billingInfo.founding);
  const plan = setupPlanOnOffer(plans, wanted);
  const plusInterval: PlusInterval = plan === "month" ? "month" : "year";
  const isMembership = plan === "month" || plan === "year";

  async function handleTierCheckout({ useTrial = false }: { useTrial?: boolean } = {}) {
    setCheckoutLoading(true);
    setError("");

    // Square checkout is a full-page navigation. If saving fails, stop here
    // rather than sending them off to pay with unsaved work.
    const persisted = await beforeCheckout();
    if (!persisted) {
      setError("We couldn't save your page just now. Please try again.");
      setCheckoutLoading(false);
      return;
    }

    try {
      // Free trial: no card. Start it here and carry on.
      if (isMembership && currentTier !== "plus" && useTrial) {
        const res = await fetch("/api/billing/start-trial", { method: "POST" });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(data.error || "Couldn't start your trial. Please try again.");
          setCheckoutLoading(false);
          return;
        }
        setCurrentTier("plus");
        setBillingInfo((b) => ({ ...b, trialEligible: false }));
        setCheckoutLoading(false);
        onDone();
        return;
      } else if (plan === "founding" && !billingInfo.foundingNumber) {
        const res = await fetch("/api/billing/onboarding-checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "founding" }),
        });
        const data = await res.json().catch(() => ({}));
        if (data.url) {
          window.location.href = data.url;
          return;
        }
        setError(data.error || "Unable to start checkout. Please try again.");
        setCheckoutLoading(false);
        return;
      } else if (isMembership && currentTier !== "plus") {
        const res = await fetch("/api/billing/onboarding-checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "plus", ...plusChoice(billingInfo.prices, plusLevel, plusInterval) }),
        });
        const data = await res.json().catch(() => ({}));
        if (data.url) {
          window.location.href = data.url;
          return;
        }
        setError(data.error || "Unable to start checkout. Please try again.");
        setCheckoutLoading(false);
        return;
      }

      // Nothing to pay for: carry on.
      onDone();
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setCheckoutLoading(false);
    }
  }

  const nothingToBuy = plan === "free" || currentTier === "plus";
  const canSupport = isMembership && billingInfo.prices.supporterAvailable;

  return (
    <>
      <div className={styles.body}>
        {head}

        {/* Inside the app, Plus is bought through Google Play or the App Store (store rules). */}
        {appMode && <AppTierStep />}

        {!appMode && activating && (
          <div className="flex items-center justify-center gap-2 py-6" role="status">
            <svg className="animate-spin" width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="10" stroke="var(--border)" strokeWidth="3" />
              <path d="M12 2a10 10 0 0 1 10 10" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" />
            </svg>
            <p className="text-sm" style={{ color: "var(--muted)" }}>
              {checkoutType === "founding" ? "Confirming your Founding Membership..." : "Starting your membership..."}
            </p>
          </div>
        )}

        {!appMode && checkoutReturned === "canceled" && !activating && (
          <p className="text-sm text-center rounded-lg px-3 py-2 mb-3" style={{ background: "var(--accent-light)", color: "var(--accent)" }}>
            No worries. Nothing was charged, and you can become a member any time from Settings.
          </p>
        )}

        {!appMode && !activating && currentTier === "plus" && checkout?.state === "success" && (
          <p className="text-sm text-center rounded-lg px-3 py-2 mb-3" role="status" style={{ background: "#eef5ec", color: "#24492f" }}>
            Thank you. You&rsquo;re a member now, and one of the people keeping these lamps lit.
          </p>
        )}

        {!appMode && !activating && (
          <div className="flex flex-col gap-3">
            {currentTier === "plus" ? (
              <div className={styles.planMine}>
                <p className={styles.planName}>
                  {billingInfo.foundingNumber ? `Founding Member #${billingInfo.foundingNumber}` : "Inkwell Plus is on"}
                </p>
                <p className={styles.planNote}>
                  {billingInfo.foundingNumber ? "Thank you. You have Plus for as long as Inkwell runs." : "You have everything members get."}
                </p>
                <PlusPoints />
              </div>
            ) : (
              <>
                <fieldset className={styles.plans}>
                  <legend className="sr-only">How you&rsquo;d like to join</legend>
                  {plans.map((p) => (
                    <label key={p.id} className={`${styles.plan}${plan === p.id ? ` ${styles.planOn}` : ""}`}>
                      <input
                        type="radio"
                        name="setup-plan"
                        value={p.id}
                        checked={plan === p.id}
                        onChange={() => setWanted(p.id)}
                        className={styles.planDot}
                      />
                      <span className={styles.planText}>
                        <span className={styles.planTop}>
                          <span className={styles.planName}>{p.name}</span>
                          <span className={styles.planPrice}>
                            {p.price}
                            {p.per && <span className={styles.planPer}> {p.per}</span>}
                          </span>
                        </span>
                        <span className={styles.planNote}>{p.note}</span>
                        {p.id === "founding" && foundingPriceNote(billingInfo.founding) && (
                          <span className={styles.planNote}>{foundingPriceNote(billingInfo.founding)}</span>
                        )}
                      </span>
                    </label>
                  ))}
                </fieldset>

                {canSupport && (
                  <label className={styles.planMore}>
                    <input
                      type="checkbox"
                      checked={plusLevel === "supporter"}
                      onChange={(e) => setPlusLevel(e.target.checked ? "supporter" : "member")}
                    />
                    <span>
                      Make it {plusPriceLabel(billingInfo.prices, "supporter", plusInterval)}:{" "}
                      {LEVEL_INFO.supporter.note.toLowerCase()}. Same Plus.
                    </span>
                  </label>
                )}

                <div className={styles.planGet}>
                  <p className={styles.planGetHead}>Every paid plan comes with Inkwell Plus</p>
                  <PlusPoints />
                </div>

                {isMembership && bills && billsLine(bills.cost, bills.covered) && (
                  <p className="membership-bills">{billsLine(bills.cost, bills.covered)}</p>
                )}
              </>
            )}
            <p className={styles.hint} style={{ textAlign: "center" }}>
              <a href="/transparency" target="_blank" rel="noopener noreferrer">See what Inkwell costs to run</a>
            </p>
          </div>
        )}

        {error && <p className={styles.error} role="alert">{error}</p>}
      </div>

      <div className={styles.foot}>
        <button type="button" className={styles.quiet} onClick={onBack}>Back</button>
        <div className={styles.footRight}>
          {appMode || activating || nothingToBuy ? (
            <button type="button" className={styles.next} onClick={onDone} disabled={activating}>
              {currentTier === "plus" ? "Continue" : "Continue for free"}
            </button>
          ) : (
            <>
              <button type="button" className={styles.quiet} onClick={onDone}>Not now</button>
              {isMembership ? (
                <div className="flex flex-col items-end gap-0.5">
                  <button type="button" className={styles.next} onClick={() => handleTierCheckout()} disabled={checkoutLoading}>
                    {checkoutLoading ? "Loading..." : `Join for ${plusPriceLabel(billingInfo.prices, plusLevel, plusInterval)}`}
                  </button>
                  {billingInfo.trialEligible && (
                    <button type="button" className={styles.linkish} onClick={() => handleTierCheckout({ useTrial: true })} disabled={checkoutLoading}>
                      or try Plus free for {billingInfo.trialDays} days first
                    </button>
                  )}
                </div>
              ) : (
                <button type="button" className={styles.next} onClick={() => handleTierCheckout()} disabled={checkoutLoading}>
                  {checkoutLoading ? "Loading..." : `Join for ${plusPrice(plans, plan)}`}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}

/** "$149 once", for the button. */
function plusPrice(plans: ReturnType<typeof setupPlans>, id: SetupPlan) {
  const p = plans.find((x) => x.id === id);
  return p ? `${p.price} ${p.per}`.trim() : "";
}

function PlusPoints() {
  return (
    <ul className={styles.planPoints}>
      {PLUS_POINTS.map((p) => (
        <li key={p.title}>{p.title}</li>
      ))}
    </ul>
  );
}

/** The Plus choice inside the app: the store's purchase panel (Google Play or the App Store). */
function AppTierStep() {
  const [status, setStatus] = useState<AppPlusStatus | null>(null);
  const load = useCallback(() => {
    fetch("/api/billing/status")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d?.data && setStatus(d.data))
      .catch(() => {});
  }, []);
  useEffect(load, [load]);
  return <AppPlusPanel status={status} onChanged={load} compact />;
}
