"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/useUser";

export default function Header() {
  const router = useRouter();
  const { user } = useUser(false);

  async function signOut() {
    await supabase().auth.signOut();
    router.replace("/");
  }

  return (
    <header className="border-b border-zinc-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link href={user ? "/clubs" : "/"} className="text-lg font-bold text-indigo-700">
          PassDown
        </Link>
        {user && (
          <div className="flex items-center gap-4 text-sm">
            <Link href="/clubs" className="text-zinc-700 hover:text-indigo-700">
              My clubs
            </Link>
            <span className="hidden text-zinc-500 sm:inline">{user.email}</span>
            <button onClick={signOut} className="rounded border border-zinc-300 px-3 py-1 hover:bg-zinc-100">
              Sign out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
