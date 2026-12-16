import { redirect } from "next/navigation"

// Redirect-only segment: it never renders UI, so opt it out of instant-navigation validation.
export const instant = false

export default function FinanceIndex() {
  redirect("/admin/finance/dashboard")
}
