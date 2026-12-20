"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { NEXT_KEY, supabase } from "@/lib/supabase";

/** Google sends people back here. The Supabase client finishes the login from the URL code. */
export default function AuthCallback() {
  const router = useRouter();
  const [error, setError] = useState("");

  useEffect(() => {
    const url = new URL(window.location.href);
    const oauthError = url.searchParams.get("error_description");
    if (oauthError) {
      setError(oauthError);
      return;
    }
    supabase()
      .auth.getSession()
      .then(({ data, error }) => {
        if (error || !data.session) {
          setError(error?.message ?? "Sign-in did not complete. Please try again.");
          return;
        }
        const next = localStorage.getItem(NEXT_KEY);
        localStorage.removeItem(NEXT_KEY);
        router.replace(next && next.startsWith("/") && !next.startsWith("//") ? next : "/clubs");
      });
  }, [router]);

  return (
    <div className="py-16 text-center">
      {error ? (
        <>
          <p className="text-red-600">{error}</p>
          <Link href="/" className="mt-4 inline-block text-indigo-700 underline">
            Back to sign in
          </Link>
        </>
      ) : (
        <p className="text-zinc-600">Signing you in…</p>
      )}
    </div>
  );
}
