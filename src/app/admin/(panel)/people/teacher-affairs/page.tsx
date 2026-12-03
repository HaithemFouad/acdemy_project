// app/admin/people/dashboard/teachers-hr/page.tsx
import { TeachersHrView } from "./teachers-hr-view";
import { CONTRACTS, ENTITLEMENTS, EVENTS, SUBSTITUTES, TEACHERS } from "./data";

export default function TeachersHrPage() {
  // TODO: fetch teacher + teacher_contract + teacher_session_event + substitute_assignment + teacher_class_entitlement
  return (
    <TeachersHrView
      teachers={TEACHERS}
      initialContracts={CONTRACTS}
      initialEvents={EVENTS}
      initialSubs={SUBSTITUTES}
      entitlements={ENTITLEMENTS}
    />
  );
}
