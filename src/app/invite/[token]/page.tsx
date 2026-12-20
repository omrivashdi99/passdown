import { Suspense } from "react";
import { PageLoader } from "@/components/ui";
import InviteView from "@/components/InviteView";

export default function InvitePage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <InviteView />
    </Suspense>
  );
}
