"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { ClubContext } from "./ClubView";
import { AnimatePresence, motion } from "motion/react";
import { Button, Notice, quickFade, riseItem, softSpring, spring } from "@/components/motion";
import { Avatar, Icon } from "@/components/ui";

type Member = { user_id: string; role: string; email: string | null; name: string | null };
type Invite = { id: string; email: string; token: string; role: string; accepted_at: string | null };

export default function MembersTab({ club, isOwner, userId }: ClubContext) {
  const [members, setMembers] = useState<Member[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"member" | "owner">("member");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");

  const load = useCallback(async () => {
    const { data: rows } = await supabase().from("club_members").select("user_id, role").eq("club_id", club.id);
    const ids = (rows ?? []).map((r) => r.user_id);
    const { data: profiles } = ids.length
      ? await supabase().from("profiles").select("id, email, name").in("id", ids)
      : { data: [] };
    setMembers(
      (rows ?? []).map((r) => {
        const p = profiles?.find((x) => x.id === r.user_id);
        return { ...r, email: p?.email ?? null, name: p?.name ?? null };
      }),
    );
    if (isOwner) {
      const { data } = await supabase()
        .from("club_invites")
        .select("id, email, token, role, accepted_at")
        .eq("club_id", club.id)
        .order("created_at");
      setInvites((data as Invite[]) ?? []);
    }
  }, [club.id, isOwner]);

  useEffect(() => {
    load();
  }, [load]);

  const inviteLink = (token: string) => `${window.location.origin}/invite/${token}`;

  async function copy(token: string) {
    await navigator.clipboard.writeText(inviteLink(token));
    setCopied(token);
    setTimeout(() => setCopied(""), 2000);
  }

  async function invite(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const { error } = await supabase()
      .from("club_invites")
      .insert({ club_id: club.id, email: email.trim().toLowerCase(), role });
    if (error) return setError(error.message);
    setEmail("");
    await load();
  }

  async function cancelInvite(id: string) {
    await supabase().from("club_invites").delete().eq("id", id);
    await load();
  }

  async function removeMember(m: Member) {
    if (!confirm(`Remove ${m.email ?? "this member"} from the club?`)) return;
    const { error } = await supabase().from("club_members").delete().eq("club_id", club.id).eq("user_id", m.user_id);
    if (error) setError(error.message);
    await load();
  }

  return (
    <div className="space-y-6">
      <ul className="card divide-y divide-line overflow-hidden">
        <AnimatePresence initial={false}>
          {members.map((m) => (
            <motion.li
              key={m.user_id}
              variants={riseItem}
              initial="hidden"
              animate="show"
              exit="exit"
              layout="position"
              className="flex items-center justify-between gap-3 px-4 py-3"
            >
              <div className="flex min-w-0 items-center gap-3">
                <Avatar text={m.name ?? m.email ?? "M"} />
                <div className="min-w-0">
                  <div className="truncate font-medium">
                    {m.name ?? m.email ?? "Member"} {m.user_id === userId && <span className="text-subtle">(you)</span>}
                  </div>
                  <div className="truncate text-sm text-subtle">{m.email}</div>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span
                  className={`badge capitalize ${m.role === "owner" ? "bg-brand-50 text-brand-700" : "bg-zinc-100 text-muted"}`}
                >
                  {m.role}
                </span>
                {isOwner && m.user_id !== userId && (
                  <Button
                    onClick={() => removeMember(m)}
                    className="btn btn-ghost btn-sm hover:bg-danger-50! hover:text-danger-700!"
                  >
                    Remove
                  </Button>
                )}
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>

      {isOwner ? (
        <div className="space-y-4">
          <form onSubmit={invite} className="card max-w-xl space-y-4 p-5 sm:p-6">
            <div>
              <h2 className="font-semibold">Invite your successor</h2>
              <p className="mt-0.5 text-sm text-subtle">
                Create an invite, then send them the link. They must sign in with Google using this exact email.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="successor@school.edu"
                aria-label="Successor email"
                className="input min-w-0 flex-1 basis-56"
                required
              />
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as "member" | "owner")}
                aria-label="Role"
                className="input w-auto cursor-pointer pr-8"
              >
                <option value="member">Member</option>
                <option value="owner">Owner</option>
              </select>
              <Button className="btn btn-primary">
                <Icon.Plus />
                Create invite
              </Button>
            </div>
            <AnimatePresence>{error && <Notice>{error}</Notice>}</AnimatePresence>
          </form>

          {invites.length > 0 && (
            <ul className="card divide-y divide-line overflow-hidden">
              <AnimatePresence initial={false}>
                {invites.map((inv) => (
                  <motion.li
                    key={inv.id}
                    layout="position"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0, transition: softSpring }}
                    exit={{ opacity: 0, transition: quickFade }}
                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
                  >
                    <span className="flex min-w-0 flex-wrap items-center gap-2">
                      <span className="truncate font-medium">{inv.email}</span>
                      <span className="badge bg-zinc-100 text-muted capitalize">{inv.role}</span>
                      {inv.accepted_at ? (
                        <span className="badge bg-success-50 text-success-700">
                          <Icon.Check size={11} strokeWidth={2.6} />
                          Accepted
                        </span>
                      ) : (
                        <span className="badge bg-warning-50 text-warning-700">Pending</span>
                      )}
                    </span>
                    {!inv.accepted_at && (
                      <span className="flex gap-1">
                        <Button onClick={() => copy(inv.token)} className="btn btn-secondary btn-sm min-w-[148px]">
                          <AnimatePresence mode="wait" initial={false}>
                            <motion.span
                              key={copied === inv.token ? "copied" : "copy"}
                              initial={{ opacity: 0, y: 4 }}
                              animate={{ opacity: 1, y: 0, transition: spring }}
                              exit={{ opacity: 0, y: -4, transition: quickFade }}
                              className={`inline-flex items-center gap-1.5 ${copied === inv.token ? "text-success-700" : ""}`}
                            >
                              {copied === inv.token ? <Icon.Check size={14} /> : <Icon.Copy size={14} />}
                              {copied === inv.token ? "Copied!" : "Copy invite link"}
                            </motion.span>
                          </AnimatePresence>
                        </Button>
                        <Button
                          onClick={() => cancelInvite(inv.id)}
                          className="btn btn-ghost btn-sm hover:bg-danger-50! hover:text-danger-700!"
                        >
                          Cancel
                        </Button>
                      </span>
                    )}
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </div>
      ) : (
        <p className="text-sm text-subtle">Only the club owner can invite people.</p>
      )}
    </div>
  );
}
