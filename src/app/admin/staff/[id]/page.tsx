import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import TeacherDetailClient from "./TeacherDetailClient";

export const dynamic = "force-dynamic";

export default async function StaffTeacherDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const role = (session.user as any).role;
  if (role !== "ADMIN") redirect("/dashboard");

  const { id } = await params;
  return <TeacherDetailClient id={id} />;
}
