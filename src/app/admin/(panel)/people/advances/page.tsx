// app/admin/(panel)/hr/advance-requests/page.tsx
import { AdvanceRequestsView } from "./advance-requests-view";
import { ADVANCE_REQUESTS } from "./data";

export default function AdvanceRequestsPage() {
  return <AdvanceRequestsView initialRequests={ADVANCE_REQUESTS} />;
}
