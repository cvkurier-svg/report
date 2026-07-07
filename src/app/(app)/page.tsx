import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { canViewDashboard } from "@/lib/constants";

export default async function HomePage() {
  const profile = await requireProfile();
  redirect(canViewDashboard(profile.role) ? "/dashboard" : "/reports");
}
