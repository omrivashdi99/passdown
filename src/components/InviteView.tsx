"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/useUser";
import { FadeIn } from "@/components/motion";
import { Icon, PageLoader } from "@/components/ui";

/** The successor opens this link, signs in with Google, and joins the club. */
export default function InviteView() {
  const { token } = useParams<{ token: string }>();
  const router = useRouter();
  const { user } = useUser(); // sends logged-out visitors to sign in, then back here
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    supabase()
      .rpc("accept_invite", { p_token: token })
      .then(({ data, error }) => {
        if (error) setError(error.message);
        else router.replace(`/clubs/${data}?tab=guide`);
      });
  }, [user, token, router]);

  return (
    <div className="py-16">
      {error ? (
        <FadeIn className="card mx-auto max-w-md p-6 text-center">
          <span className="mx-auto grid size-11 place-items-center rounded-full bg-danger-50 text-danger-600">
            <Icon.Alert size={20} />
          </span>
          <p className="mt-4 text-danger-700">{error}</p>
          {user && <p className="mt-2 text-sm text-subtle">You are signed in as {user.email}.</p>}
        </FadeIn>
      ) : (
        <PageLoader label="Joining the club…" />
      )}
    </div>
  );
}
