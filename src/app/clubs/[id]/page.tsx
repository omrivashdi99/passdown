import { Suspense } from "react";
import { PageLoader } from "@/components/ui";
import ClubView from "@/components/club/ClubView";

export default function ClubPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <ClubView />
    </Suspense>
  );
}
