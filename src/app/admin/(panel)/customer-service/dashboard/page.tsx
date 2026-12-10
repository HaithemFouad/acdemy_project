import type { Metadata } from "next";
import { CustomerServiceDashboardView } from "./cs-dashboard-view";

export const metadata: Metadata = {
  title: "لوحة خدمة العملاء — هيومان ريزينج V2",
};

export default function CustomerServiceDashboardPage() {
  return <CustomerServiceDashboardView />;
}
