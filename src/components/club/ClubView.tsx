"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/useUser";
import FilesTab from "./FilesTab";
import GapsTab from "./GapsTab";
import GuideTab from "./GuideTab";
import AskTab from "./AskTab";
import MembersTab from "./MembersTab";
import BillingTab from "./BillingTab";

export type Club = {
  id: string;
  name: string;
  school: string | null;
  plan: "free" | "club";
  plan_renews_at: string | null;
  stripe_customer_id: string | null;
};

export type ClubContext = { club: Club; isOwner: boolean; userId: string; reloadClub: () => Promise<void> };

const TABS = [
  ["files", "Files"],
  ["gaps", "Fill the gaps"],
  ["guide", "Handover guide"],
  ["ask", "Ask"],
  ["members", "Members"],
  ["billing", "Billing"],
] as const;
type Tab = (typeof TABS)[number][0];

export default function ClubView() {
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user } = useUser();
  const [club, setClub] = useState<Club | null>(null);
  const [isOwner, setIsOwner] = useState(false);
  const [notFound, setNotFound] = useState(false);

  const requested = searchParams.get("tab") as Tab | null;
  const tab: Tab = TABS.some(([key]) => key === requested) ? requested! : "files";

  const reloadClub = useCallback(async () => {
    const { data } = await supabase()
      .from("clubs")
      .select("id, name, school, plan, plan_renews_at, stripe_customer_id")
      .eq("id", id)
      .maybeSingle();
    if (!data) return setNotFound(true);
    setClub(data as Club);
  }, [id]);

  useEffect(() => {
    if (!user) return;
    reloadClub();
    supabase()
      .from("club_members")
      .select("role")
      .eq("club_id", id)
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => setIsOwner(data?.role === "owner"));
  }, [user, id, reloadClub]);

  if (notFound) {
    return (
      <p>
        Club not found, or you are not a member.{" "}
        <Link href="/clubs" className="text-indigo-700 underline">
          Back to my clubs
        </Link>
      </p>
    );
  }
  if (!user || !club) return <p className="text-zinc-500">Loading…</p>;

  const ctx: ClubContext = { club, isOwner, userId: user.id, reloadClub };

  return (
    <div className="space-y-6">
      <div>
        <Link href="/clubs" className="text-sm text-zinc-500 hover:text-indigo-700">
          ← My clubs
        </Link>
        <h1 className="mt-1 text-2xl font-bold">{club.name}</h1>
        <p className="text-sm text-zinc-500">
          {club.school ?? "No school set"} · {club.plan === "club" ? "PassDown Club" : "Free plan"} ·{" "}
          {isOwner ? "Owner" : "Member"}
        </p>
      </div>

      <nav className="flex flex-wrap gap-1 border-b border-zinc-200">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            onClick={() => router.replace(`/clubs/${id}?tab=${key}`)}
            className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium ${
              tab === key ? "border-indigo-600 text-indigo-700" : "border-transparent text-zinc-600 hover:text-zinc-900"
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === "files" && <FilesTab {...ctx} />}
      {tab === "gaps" && <GapsTab {...ctx} />}
      {tab === "guide" && <GuideTab {...ctx} />}
      {tab === "ask" && <AskTab {...ctx} />}
      {tab === "members" && <MembersTab {...ctx} />}
      {tab === "billing" && <BillingTab {...ctx} checkout={searchParams.get("checkout")} />}
    </div>
  );
}
