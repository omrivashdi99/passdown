"use client";

import { useEffect, useState } from "react";
import { callFunction } from "@/lib/supabase";
import type { ClubContext } from "./ClubView";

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

  return (
    <div className="space-y-6">
      {checkout === "success" && (
        <p className="rounded bg-green-50 px-4 py-2 text-green-800">
          {paid ? "Payment received. Your club is now on PassDown Club." : "Payment received. Activating your plan…"}
        </p>
      )}
      {checkout === "cancel" && <p className="rounded bg-zinc-100 px-4 py-2 text-zinc-700">Checkout cancelled.</p>}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className={`rounded-lg border bg-white p-5 ${!paid ? "border-indigo-500" : "border-zinc-200"}`}>
          <h2 className="font-semibold">Free</h2>
          <p className="text-2xl font-bold">$0</p>
          <ul className="mt-3 space-y-1 text-sm text-zinc-600">
            <li>3 files</li>
            <li>10 questions per month</li>
            <li>One handover guide</li>
            <li>Invite your successor</li>
          </ul>
          {!paid && <p className="mt-3 text-sm font-semibold text-indigo-700">Current plan</p>}
        </div>
        <div className={`rounded-lg border bg-white p-5 ${paid ? "border-indigo-500" : "border-zinc-200"}`}>
          <h2 className="font-semibold">PassDown Club</h2>
          <p className="text-2xl font-bold">
            $29<span className="text-base font-normal text-zinc-500"> per club / year</span>
          </p>
          <ul className="mt-3 space-y-1 text-sm text-zinc-600">
            <li>Unlimited files (fair use)</li>
            <li>Unlimited questions (fair use)</li>
            <li>Regenerate the guide anytime</li>
            <li>Invite your successor</li>
          </ul>
          {paid && (
            <p className="mt-3 text-sm font-semibold text-indigo-700">
              Current plan
              {club.plan_renews_at && ` · renews ${new Date(club.plan_renews_at).toLocaleDateString()}`}
            </p>
          )}
        </div>
      </div>

      {isOwner ? (
        <div className="flex flex-wrap gap-3">
          {!paid && (
            <button
              onClick={() => go("checkout")}
              disabled={busy}
              className="rounded bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {busy ? "Opening Stripe…" : "Upgrade for $29/year"}
            </button>
          )}
          {club.stripe_customer_id && (
            <button
              onClick={() => go("portal")}
              disabled={busy}
              className="rounded border border-zinc-300 px-4 py-2 font-semibold hover:bg-zinc-100 disabled:opacity-50"
            >
              Manage subscription
            </button>
          )}
        </div>
      ) : (
        <p className="text-sm text-zinc-500">Only the club owner can change the plan.</p>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
      <p className="text-xs text-zinc-400">Payments run in Stripe test mode. Test card: 4242 4242 4242 4242.</p>
    </div>
  );
}
