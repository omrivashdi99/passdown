"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/useUser";
import { Button } from "@/components/motion";
import { LogoMark } from "@/components/ui";

export default function Header() {
  const router = useRouter();
  const { user } = useUser(false);

  async function signOut() {
    await supabase().auth.signOut();
    router.replace("/");
  }

  return (
    <header className="sticky top-0 z-30 border-b border-line/80 bg-white/80 backdrop-blur-md supports-[backdrop-filter]:bg-white/70">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
        <Link
          href={user ? "/clubs" : "/"}
          className="group flex items-center gap-2 rounded-lg text-[17px] font-semibold tracking-tight text-ink"
        >
          <span className="transition-transform duration-300 ease-(--ease-out-expo) group-hover:-rotate-6">
            <LogoMark />
          </span>
          PassDown
        </Link>
        <AnimatePresence>
          {user && (
            <motion.div
              key="account"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-1.5 text-sm sm:gap-3"
            >
              <Link href="/clubs" className="btn btn-ghost btn-sm">
                My clubs
              </Link>
              <span className="hidden max-w-[220px] truncate text-subtle md:inline">{user.email}</span>
              <Button onClick={signOut} className="btn btn-secondary btn-sm">
                Sign out
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
