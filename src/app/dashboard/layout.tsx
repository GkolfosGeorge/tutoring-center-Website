import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getCurrentYear } from "@/lib/schoolYear";
import { canStudentCreate } from "@/lib/theoryTest/store";
import DashboardLayout from "@/components/dashboard/DashboardLayout";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session) redirect("/login");

  const role = (session.user as any).role;
  if (role === "ADMIN") redirect("/admin");

  // Το «Τεστ θεωρίας» φαίνεται σε όσους μπορούν να φτιάξουν ή έχουν ήδη τεστ.
  const profileId = (session.user as any).studentProfileId as string | null;
  const showTheoryTest =
    !!profileId &&
    ((await canStudentCreate(profileId, (await getCurrentYear()).id)) ||
      (await prisma.theoryTest.count({ where: { studentId: profileId } })) > 0);

  return (
    <DashboardLayout userName={session.user?.name ?? "Μαθητής"} showTheoryTest={showTheoryTest}>
      {children}
    </DashboardLayout>
  );
}
