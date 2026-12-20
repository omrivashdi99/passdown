"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { NEXT_KEY, supabase } from "./supabase";

/** Returns the signed-in user. If `required`, sends logged-out visitors to the home page. */
export function useUser(required = true) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    supabase()
      .auth.getUser()
      .then(({ data }) => {
        if (!active) return;
        setUser(data.user);
        setLoading(false);
        if (required && !data.user) {
          localStorage.setItem(NEXT_KEY, window.location.pathname + window.location.search);
          router.replace("/");
        }
      });
    const { data: sub } = supabase().auth.onAuthStateChange((_event, session) => {
      if (active) setUser(session?.user ?? null);
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [required, router]);

  return { user, loading };
}
