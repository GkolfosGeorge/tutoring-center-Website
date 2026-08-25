import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import EvaluationDashboardClient from "./EvaluationDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminEvaluationPage() {
  const session = await auth();
  if (!session) redirect("/login");
  const role = (session.user as any).role;
  if (role !== "ADMIN") redirect("/dashboard");

  return <EvaluationDashboardClient />;
}
