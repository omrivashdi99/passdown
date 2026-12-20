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
import { AnimatePresence, motion } from "motion/react";
import { FadeIn, quickFade, softSpring, spring } from "@/components/motion";
import { Avatar, Icon, PageLoader } from "@/components/ui";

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

const TAB_ICONS: Record<Tab, (p: { size?: number; className?: string }) => React.ReactNode> = {
  files: Icon.File,
  gaps: Icon.Question,
  guide: Icon.Book,
  ask: Icon.Chat,
  members: Icon.Users,
  billing: Icon.Card,
};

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
      <FadeIn className="card mx-auto max-w-md p-6 text-center">
        <p className="text-muted">Club not found, or you are not a member.</p>
        <Link href="/clubs" className="btn btn-secondary mt-4">
          <Icon.ArrowLeft />
          Back to my clubs
        </Link>
      </FadeIn>
    );
  }
  if (!user || !club) return <PageLoader />;

  const ctx: ClubContext = { club, isOwner, userId: user.id, reloadClub };

  return (
    <div className="space-y-6">
      <FadeIn>
        <Link
          href="/clubs"
          className="group inline-flex items-center gap-1.5 text-sm text-subtle transition-colors hover:text-brand-700"
        >
          <Icon.ArrowLeft
            size={14}
            className="transition-transform duration-300 ease-(--ease-out-expo) group-hover:-translate-x-0.5"
          />
          My clubs
        </Link>
        <div className="mt-3 flex items-center gap-4">
          <Avatar text={club.name} size={52} />
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-semibold tracking-tight sm:text-3xl">{club.name}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-subtle">
              <span>{club.school ?? "No school set"}</span>
              <span className={`badge ${club.plan === "club" ? "bg-brand-50 text-brand-700" : "bg-zinc-100 text-muted"}`}>
                {club.plan === "club" ? "PassDown Club" : "Free plan"}
              </span>
              <span className="badge bg-zinc-100 text-muted">{isOwner ? "Owner" : "Member"}</span>
            </div>
          </div>
        </div>
      </FadeIn>

      <nav
        aria-label="Club sections"
        className="no-scrollbar -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0"
      >
        <div className="inline-flex min-w-full gap-1 rounded-2xl border border-line bg-white/70 p-1 shadow-xs sm:min-w-0">
          {TABS.map(([key, label]) => {
            const TabIcon = TAB_ICONS[key];
            const active = tab === key;
            return (
              <button
                key={key}
                onClick={() => router.replace(`/clubs/${id}?tab=${key}`)}
                aria-current={active ? "page" : undefined}
                className={`relative flex shrink-0 cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium whitespace-nowrap transition-colors duration-200 ${
                  active ? "text-brand-800" : "text-muted hover:text-ink"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="club-tab-indicator"
                    transition={spring}
                    className="absolute inset-0 rounded-xl bg-brand-50 ring-1 ring-brand-200/70"
                  />
                )}
                <TabIcon size={16} className="relative" />
                <span className="relative">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0, transition: softSpring }}
          exit={{ opacity: 0, transition: quickFade }}
        >
          {tab === "files" && <FilesTab {...ctx} />}
          {tab === "gaps" && <GapsTab {...ctx} />}
          {tab === "guide" && <GuideTab {...ctx} />}
          {tab === "ask" && <AskTab {...ctx} />}
          {tab === "members" && <MembersTab {...ctx} />}
          {tab === "billing" && <BillingTab {...ctx} checkout={searchParams.get("checkout")} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
