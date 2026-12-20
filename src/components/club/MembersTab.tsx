"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { ClubContext } from "./ClubView";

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
      <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white">
        {members.map((m) => (
          <li key={m.user_id} className="flex items-center justify-between px-4 py-3">
            <div>
              <div className="font-medium">
                {m.name ?? m.email ?? "Member"} {m.user_id === userId && <span className="text-zinc-400">(you)</span>}
              </div>
              <div className="text-sm text-zinc-500">{m.email}</div>
            </div>
            <div className="flex items-center gap-3">
              <span className="rounded bg-zinc-100 px-2 py-0.5 text-xs font-semibold capitalize">{m.role}</span>
              {isOwner && m.user_id !== userId && (
                <button onClick={() => removeMember(m)} className="text-sm text-zinc-500 hover:text-red-600">
                  Remove
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>

      {isOwner ? (
        <div className="space-y-4">
          <form onSubmit={invite} className="max-w-xl space-y-3 rounded-lg border border-zinc-200 bg-white p-4">
            <h2 className="font-semibold">Invite your successor</h2>
            <p className="text-sm text-zinc-500">
              Create an invite, then send them the link. They must sign in with Google using this exact email.
            </p>
            <div className="flex flex-wrap gap-2">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="successor@school.edu"
                className="min-w-0 flex-1 rounded border border-zinc-300 px-3 py-2"
                required
              />
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as "member" | "owner")}
                className="rounded border border-zinc-300 px-2 py-2"
              >
                <option value="member">Member</option>
                <option value="owner">Owner</option>
              </select>
              <button className="rounded bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700">
                Create invite
              </button>
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
          </form>

          {invites.length > 0 && (
            <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white">
              {invites.map((inv) => (
                <li key={inv.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                  <span>
                    {inv.email} · <span className="capitalize">{inv.role}</span> ·{" "}
                    {inv.accepted_at ? <span className="text-green-700">Accepted</span> : "Pending"}
                  </span>
                  {!inv.accepted_at && (
                    <span className="flex gap-3">
                      <button onClick={() => copy(inv.token)} className="text-indigo-700 hover:underline">
                        {copied === inv.token ? "Copied!" : "Copy invite link"}
                      </button>
                      <button onClick={() => cancelInvite(inv.id)} className="text-zinc-500 hover:text-red-600">
                        Cancel
                      </button>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <p className="text-sm text-zinc-500">Only the club owner can invite people.</p>
      )}
    </div>
  );
}
