import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import AdminLayout from "@/components/admin/AdminLayout";
import { listYears, getSelectedYear } from "@/lib/schoolYear";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session) redirect("/login");

  const role = (session.user as any).role;
  if (role === "STUDENT") redirect("/dashboard");

  const [years, selected] = await Promise.all([listYears(), getSelectedYear()]);

  return (
    <AdminLayout
      userName={session.user?.name ?? ""}
      role={role}
      years={years.map((y) => ({ id: y.id, name: y.name, isCurrent: y.isCurrent }))}
      selectedYearId={selected.id}
      selectedYearName={selected.name}
      yearLocked={selected.locked}
    >
      {children}
    </AdminLayout>
  );
}
