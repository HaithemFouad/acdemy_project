import { redirect } from "next/navigation";

export const instant = false;

export default function PeopleIndexPage() {
  redirect("/admin/people/dashboard");
}
