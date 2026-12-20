import { Suspense } from "react";
import InviteView from "@/components/InviteView";

export default function InvitePage() {
  return (
    <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
      <InviteView />
    </Suspense>
  );
}
