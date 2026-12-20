import { Suspense } from "react";
import ClubView from "@/components/club/ClubView";

export default function ClubPage() {
  return (
    <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
      <ClubView />
    </Suspense>
  );
}
