"use client";

/**
 * "Keep the lamps lit": the one place setup asks about membership. Free,
 * Member / Supporter (monthly or yearly), the free trial, and Founding while
 * seats remain. The checkout calls, the return from Square and the wait for
 * the payment to register are the same ones the earlier wizard used; only
 * the frame around them changed.
 *
 * The API sends people back to `/welcome?checkout=success|canceled&type=…`,
 * which the page turns into the `checkout` prop here.
 */

import { useCallback, useEffect, useState } from "react";
import {
  PLUS_POINTS,
  foundingPriceNote,
  billsLine,
  LEVEL_INFO,
  plusChoice,
  plusPriceLabel,
  plusPricesFrom,
  type FoundingStatus,
  type PlusInterval,
  type PlusLevel,
  type PlusPrices,
} from "@/lib/plus-pitch";
import { MembershipPicker } from "@/components/membership-picker";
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
  const [selectedTier, setSelectedTier] = useState<Tier>(startingTier === "plus" ? "plus" : initialTier);
  // Membership: yearly first, Member (today's price) pre-selected.
  const [plusInterval, setPlusInterval] = useState<PlusInterval>("year");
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
            setSelectedTier("plus");
            setActivating(false);
            setCheckoutReturned(null);
            return;
          }
          if (checkoutType === "founding" && user?.founding_member_number) {
            setCurrentTier("plus");
            setSelectedTier("plus");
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
          setSelectedTier("plus");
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
      if (selectedTier === "plus" && currentTier !== "plus" && useTrial) {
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
      } else if (selectedTier === "founding" && !billingInfo.foundingNumber) {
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
      } else if (selectedTier === "plus" && currentTier !== "plus") {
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

  const nothingToBuy = selectedTier === "free" || currentTier === "plus";
  const showFounding =
    (billingInfo.founding && (billingInfo.founding.remaining > 0 || billingInfo.foundingNumber) && currentTier !== "plus") ||
    !!billingInfo.foundingNumber;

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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Free */}
              <button
                type="button"
                onClick={() => { if (currentTier !== "plus" && !billingInfo.foundingNumber) setSelectedTier("free"); }}
                aria-pressed={selectedTier === "free"}
                className="onboarding-tier-card rounded-xl border-2 p-4 text-left transition-all"
                style={{
                  borderColor: selectedTier === "free" ? "var(--accent)" : "var(--border)",
                  background: "var(--surface)",
                  opacity: currentTier === "plus" ? 0.5 : 1,
                  cursor: currentTier === "plus" ? "default" : "pointer",
                }}
              >
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-semibold">Free</p>
                  {selectedTier === "free" && <Tick />}
                </div>
                <p className="text-2xl font-bold mb-3">$0<span className="text-xs font-normal" style={{ color: "var(--muted)" }}> /month</span></p>
                <ul className="space-y-1.5 text-xs" style={{ color: "var(--muted)" }}>
                  {["Unlimited entries", "8 profile themes", "Newsletter (500 subs)", "RSS feed", "Per-entry privacy", "100 MB images"].map((item) => (
                    <li key={item} className="flex gap-1.5 items-start">
                      <span style={{ color: "var(--success)" }}>&#10003;</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </button>

              {/* Plus */}
              <button
                type="button"
                onClick={() => setSelectedTier("plus")}
                aria-pressed={selectedTier === "plus"}
                className="onboarding-tier-card rounded-xl border-2 p-4 text-left transition-all relative"
                style={{
                  borderColor: selectedTier === "plus" ? "var(--accent)" : "var(--border)",
                  background: "var(--surface)",
                }}
              >
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-semibold" style={{ color: "var(--accent)" }}>
                    {LEVEL_INFO[plusChoice(billingInfo.prices, plusLevel, plusInterval).level].name}{" "}
                    <span className="font-normal" style={{ color: "var(--muted)" }}>&middot; Inkwell Plus</span>
                  </p>
                  {(selectedTier === "plus" || currentTier === "plus") && <Tick />}
                </div>
                <p className="text-2xl font-bold mb-1">
                  {plusPriceLabel(billingInfo.prices, plusLevel, plusInterval).replace(/ a (year|month)$/, "")}
                  <span className="text-xs font-normal" style={{ color: "var(--muted)" }}>
                    {plusChoice(billingInfo.prices, plusLevel, plusInterval).interval === "year" ? " /year" : " /month"}
                  </span>
                </p>
                <p className="text-xs mb-2" style={{ color: "var(--muted)" }}>Keeps Inkwell running</p>
                {currentTier === "plus" && (
                  <p className="text-xs font-medium mb-2" style={{ color: "var(--accent)" }}>Active</p>
                )}
                <ul className="space-y-1.5 text-xs" style={{ color: "var(--muted)" }}>
                  {["Everything in Free", ...PLUS_POINTS.map((p) => p.title)].map((item) => (
                    <li key={item} className="flex gap-1.5 items-start">
                      <span style={{ color: "var(--accent)" }}>&#10003;</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </button>
            </div>

            {/* How often and how much */}
            {selectedTier === "plus" && currentTier !== "plus" && (
              <div className="flex flex-col gap-2">
                <MembershipPicker
                  prices={billingInfo.prices}
                  level={plusLevel}
                  interval={plusInterval}
                  onLevel={setPlusLevel}
                  onInterval={setPlusInterval}
                />
                {bills && billsLine(bills.cost, bills.covered) && (
                  <p className="membership-bills">{billsLine(bills.cost, bills.covered)}</p>
                )}
              </div>
            )}

            {/* Founding Member */}
            {showFounding ? (
              <button
                type="button"
                onClick={() => { if (!billingInfo.foundingNumber) setSelectedTier("founding"); }}
                aria-pressed={selectedTier === "founding"}
                className="onboarding-tier-card rounded-xl border-2 p-4 text-left transition-all"
                style={{
                  borderColor: selectedTier === "founding" || billingInfo.foundingNumber ? "var(--accent)" : "var(--border)",
                  background: "var(--surface)",
                }}
              >
                <div className="flex items-center justify-between gap-3 mb-1">
                  <p className="text-sm font-semibold" style={{ fontFamily: "var(--font-lora, Georgia, serif)" }}>
                    {billingInfo.foundingNumber ? `Founding Member #${billingInfo.foundingNumber}` : "Founding Member"}
                  </p>
                  <span className="text-xs whitespace-nowrap" style={{ color: "var(--accent)" }}>
                    {billingInfo.foundingNumber
                      ? "Thank you"
                      : `$${(billingInfo.founding?.price_cents ?? 14900) / 100} once · ${billingInfo.founding?.remaining} of ${billingInfo.founding?.cap} left`}
                  </span>
                </div>
                {!billingInfo.foundingNumber && foundingPriceNote(billingInfo.founding) && (
                  <p className="text-xs font-medium mb-1" style={{ color: "var(--accent)" }}>
                    {foundingPriceNote(billingInfo.founding)}
                  </p>
                )}
                <p className="text-xs" style={{ color: "var(--muted)" }}>
                  Inkwell is run by one person. Pay once to help fund it and get Plus for as long as Inkwell runs,
                  plus a numbered badge.
                </p>
              </button>
            ) : null}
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
              {selectedTier === "plus" ? (
                <div className="flex flex-col items-end gap-0.5">
                  <button type="button" className={styles.next} onClick={() => handleTierCheckout()} disabled={checkoutLoading}>
                    {checkoutLoading ? "Loading..." : `Become a member — ${plusPriceLabel(billingInfo.prices, plusLevel, plusInterval)}`}
                  </button>
                  {billingInfo.trialEligible && (
                    <button type="button" className={styles.linkish} onClick={() => handleTierCheckout({ useTrial: true })} disabled={checkoutLoading}>
                      or try Plus free for {billingInfo.trialDays} days first
                    </button>
                  )}
                </div>
              ) : (
                <button type="button" className={styles.next} onClick={() => handleTierCheckout()} disabled={checkoutLoading}>
                  {checkoutLoading ? "Loading..." : "Continue to checkout"}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}

function Tick() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="var(--accent)" />
      <path d="M8 12l3 3 5-5" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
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
