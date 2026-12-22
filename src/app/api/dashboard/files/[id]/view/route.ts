import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getCurrentYear } from "@/lib/schoolYear";
import { readFile } from "fs/promises";
import { courseFilePath, mimeFor } from "@/lib/uploadStorage";
import { EPAL_CLASSES } from "@/lib/subjects";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const file = await prisma.courseFile.findUnique({ where: { id } });
  if (!file) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const role = (session.user as any).role;
  if (role === "STUDENT") {
    const profileId = (session.user as any).studentProfileId;
    const profile = profileId
      ? await prisma.studentProfile.findUnique({ where: { id: profileId }, include: { enrollments: true } })
      : null;
    const currentYear = await getCurrentYear();
    const enrolledSubjects = profile?.enrollments.filter((e) => e.schoolYearId === currentYear.id).map((e) => e.subject) ?? [];
    const isEpal = !!profile?.classYear && EPAL_CLASSES.includes(profile.classYear);
    const entitled =
      file.schoolYearId === currentYear.id &&
      enrolledSubjects.includes(file.subject) &&
      (file.classYear === null || file.classYear === profile?.classYear || (isEpal && file.classYear === "ΕΠΑΛ"));
    if (!entitled) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let buffer: Buffer;
  try {
    buffer = await readFile(courseFilePath(file.fileName));
  } catch {
    return NextResponse.json({ error: "Το αρχείο δεν βρέθηκε στον δίσκο" }, { status: 404 });
  }

  // Flip book = μόνο προβολή στον browser, ποτέ λήψη.
  const wantsDownload = new URL(req.url).searchParams.get("download") === "1" && !file.isFlipbook;
  const ext = file.fileName.includes(".") ? file.fileName.slice(file.fileName.lastIndexOf(".")) : "";
  const downloadName = encodeURIComponent(`${file.title}${file.title.toLowerCase().endsWith(ext.toLowerCase()) ? "" : ext}`);

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": mimeFor(file.fileName),
      "Content-Disposition": wantsDownload ? `attachment; filename*=UTF-8''${downloadName}` : "inline",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
