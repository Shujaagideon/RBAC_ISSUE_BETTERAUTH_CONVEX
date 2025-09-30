import { FancyLoader } from "@/components/LoadingIndicator";
import { Suspense } from "react";
import { InviteClientPage } from "./InviteClientPage";

// This Server Component captures the dynamic [slug] from the URL.
// We then wrap the actual logic (in InviteClientPage) with Suspense.
export default function InvitePage({ params }: { params: { slug: string } }) {
  return (
    <Suspense fallback={<FancyLoader fullscreen label="Loading invitation..." />}>
      <InviteClientPage organizationSlug={params.slug} />
    </Suspense>
  );
}