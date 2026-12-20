"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { NEXT_KEY, supabase } from "@/lib/supabase";
import { FadeIn } from "@/components/motion";
import { Icon, PageLoader } from "@/components/ui";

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
    <div className="py-16">
      {error ? (
        <FadeIn className="card mx-auto max-w-md p-6 text-center">
          <span className="mx-auto grid size-11 place-items-center rounded-full bg-danger-50 text-danger-600">
            <Icon.Alert size={20} />
          </span>
          <p className="mt-4 text-danger-700">{error}</p>
          <Link href="/" className="btn btn-secondary mt-5">
            <Icon.ArrowLeft />
            Back to sign in
          </Link>
        </FadeIn>
      ) : (
        <PageLoader label="Signing you in…" />
      )}
    </div>
  );
}
