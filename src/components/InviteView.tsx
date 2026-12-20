"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/useUser";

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
    <div className="py-16 text-center">
      {error ? (
        <>
          <p className="text-red-600">{error}</p>
          {user && <p className="mt-2 text-sm text-zinc-500">You are signed in as {user.email}.</p>}
        </>
      ) : (
        <p className="text-zinc-600">Joining the club…</p>
      )}
    </div>
  );
}
