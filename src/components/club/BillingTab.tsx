"use client";

import { useEffect, useState } from "react";
import { callFunction } from "@/lib/supabase";
import type { ClubContext } from "./ClubView";
import { AnimatePresence, motion } from "motion/react";
import { Button, Notice, riseItem, spring, staggerList } from "@/components/motion";
import { Icon, Spinner } from "@/components/ui";

export default function BillingTab({ club, isOwner, reloadClub, checkout }: ClubContext & { checkout: string | null }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // After Stripe Checkout, the webhook may take a few seconds to upgrade the club.
  useEffect(() => {
    if (checkout !== "success" || club.plan === "club") return;
    const timer = setInterval(reloadClub, 2000);
    return () => clearInterval(timer);
  }, [checkout, club.plan, reloadClub]);

  async function go(action: "checkout" | "portal") {
    setBusy(true);
    setError("");
    try {
      const { url } = await callFunction<{ url: string }>("create-stripe-session", { club_id: club.id, action });
      window.location.href = url;
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  }

  const paid = club.plan === "club";

  const plans = [
    {
      key: "free",
      name: "Free",
      price: "$0",
      period: "",
      features: ["3 files", "10 questions per month", "One handover guide", "Invite your successor"],
      current: !paid,
    },
    {
      key: "club",
      name: "PassDown Club",
      price: "$29",
      period: " per club / year",
      features: [
        "Unlimited files (fair use)",
        "Unlimited questions (fair use)",
        "Regenerate the guide anytime",
        "Invite your successor",
      ],
      current: paid,
    },
  ];

  return (
    <div className="space-y-6">
      <AnimatePresence mode="wait">
        {checkout === "success" && (
          <Notice key={paid ? "paid" : "activating"} tone="success">
            <span className="inline-flex items-center gap-2">
              {paid ? <Icon.Check size={16} /> : <Spinner size={14} />}
              {paid ? "Payment received. Your club is now on PassDown Club." : "Payment received. Activating your plan…"}
            </span>
          </Notice>
        )}
        {checkout === "cancel" && (
          <Notice key="cancel" tone="neutral">
            Checkout cancelled.
          </Notice>
        )}
      </AnimatePresence>

      <motion.div variants={staggerList} initial="hidden" animate="show" className="grid gap-4 sm:grid-cols-2">
        {plans.map((plan) => (
          <motion.div
            key={plan.key}
            variants={riseItem}
            className={`relative rounded-3xl border bg-surface p-6 transition-colors duration-300 ${
              plan.current ? "border-brand-400 ring-4 ring-brand-100" : "border-line shadow-card"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-semibold">{plan.name}</h2>
              {plan.current && (
                <motion.span
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1, transition: spring }}
                  className="badge bg-brand-600 text-white"
                >
                  Current plan
                </motion.span>
              )}
            </div>
            <p className="mt-3 text-3xl font-semibold tracking-tight">
              {plan.price}
              {plan.period && <span className="text-base font-normal text-subtle">{plan.period}</span>}
            </p>
            <ul className="mt-5 space-y-2.5 text-sm text-muted">
              {plan.features.map((f) => (
                <li key={f} className="flex items-center gap-2.5">
                  <span className="grid size-5 place-items-center rounded-full bg-brand-50 text-brand-700">
                    <Icon.Check size={12} strokeWidth={2.4} />
                  </span>
                  {f}
                </li>
              ))}
            </ul>
            {plan.key === "club" && paid && club.plan_renews_at && (
              <p className="mt-4 text-sm font-medium text-brand-700">
                Renews {new Date(club.plan_renews_at).toLocaleDateString()}
              </p>
            )}
          </motion.div>
        ))}
      </motion.div>

      {isOwner ? (
        <div className="flex flex-wrap gap-3">
          {!paid && (
            <Button onClick={() => go("checkout")} disabled={busy} className="btn btn-primary btn-lg">
              {busy ? <Spinner /> : <Icon.Sparkle />}
              {busy ? "Opening Stripe…" : "Upgrade for $29/year"}
            </Button>
          )}
          {club.stripe_customer_id && (
            <Button onClick={() => go("portal")} disabled={busy} className="btn btn-secondary btn-lg">
              <Icon.Card />
              Manage subscription
            </Button>
          )}
        </div>
      ) : (
        <p className="text-sm text-subtle">Only the club owner can change the plan.</p>
      )}
      <AnimatePresence>{error && <Notice>{error}</Notice>}</AnimatePresence>
      <p className="text-xs text-subtle">Payments run in Stripe test mode. Test card: 4242 4242 4242 4242.</p>
    </div>
  );
}
