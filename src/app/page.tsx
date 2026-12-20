"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function Home() {
  const router = useRouter();
  const [error, setError] = useState("");

  useEffect(() => {
    supabase()
      .auth.getUser()
      .then(({ data }) => {
        if (data.user) router.replace("/clubs");
      });
  }, [router]);

  async function signIn() {
    setError("");
    const { error } = await supabase().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) setError(error.message);
  }

  return (
    <div className="mx-auto max-w-2xl py-16 text-center">
      <h1 className="text-4xl font-bold tracking-tight">Don&apos;t let your club start from zero.</h1>
      <p className="mt-4 text-lg text-zinc-600">
        Upload your club&apos;s files, answer a few questions, and PassDown writes a handover guide for the next
        president. They can then ask questions like &ldquo;How much did we spend on the October event?&rdquo;
      </p>
      <button
        onClick={signIn}
        className="mt-8 rounded-lg bg-indigo-600 px-6 py-3 font-semibold text-white shadow hover:bg-indigo-700"
      >
        Sign in with Google
      </button>
      {error && <p className="mt-4 text-red-600">{error}</p>}

      <div className="mt-16 grid gap-4 text-left sm:grid-cols-3">
        {[
          ["1. Upload", "PDF, Word, Excel, CSV or text files: budgets, meeting notes, event plans."],
          ["2. Fill the gaps", "The AI asks about anything missing, like your advisor or vendors."],
          ["3. Hand over", "A 7-section guide plus a Q&A that cites the file every answer came from."],
        ].map(([title, text]) => (
          <div key={title} className="rounded-lg border border-zinc-200 bg-white p-4">
            <h2 className="font-semibold">{title}</h2>
            <p className="mt-1 text-sm text-zinc-600">{text}</p>
          </div>
        ))}
      </div>
      <p className="mt-8 text-sm text-zinc-500">
        Free: 3 files and 10 questions a month. PassDown Club: $29 per club per year.
      </p>
    </div>
  );
}
