import { NextRequest, NextResponse } from "next/server";
import { readFile } from "fs/promises";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { examFilePath, mimeFor } from "@/lib/uploadStorage";

// Τα PDF εκφωνήσεων/λύσεων διαγωνισμάτων — ADMIN, ή μαθητής που ανήκει σε Τμήμα του διαγωνίσματος.
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const role = (session.user as any).role;

  const { id } = await params;
  const type = new URL(req.url).searchParams.get("type");
  if (type !== "ekfoniseis" && type !== "lyseis") {
    return NextResponse.json({ error: "Invalid type" }, { status: 400 });
  }

  if (role !== "ADMIN") {
    const profileId = (session.user as any).studentProfileId as string | null;
    const member = profileId
      ? await prisma.examGroup.findFirst({
          where: { examId: id, group: { members: { some: { studentId: profileId } } } },
          select: { id: true },
        })
      : null;
    if (!member) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const exam = await prisma.exam.findUnique({ where: { id }, select: { title: true, ekfoniseisPath: true, lyseisPath: true } });
  const stored = type === "ekfoniseis" ? exam?.ekfoniseisPath : exam?.lyseisPath;
  if (!stored) return NextResponse.json({ error: "Not found" }, { status: 404 });

  let buffer: Buffer;
  try {
    buffer = await readFile(examFilePath(stored));
  } catch {
    return NextResponse.json({ error: "Το αρχείο δεν βρέθηκε στον δίσκο" }, { status: 404 });
  }

  const wantsDownload = new URL(req.url).searchParams.get("download") === "1";
  const label = type === "ekfoniseis" ? "Εκφωνήσεις" : "Λύσεις";
  const downloadName = encodeURIComponent(`${exam?.title ?? "Διαγώνισμα"} - ${label}.pdf`);

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": mimeFor(stored),
      "Content-Disposition": wantsDownload ? `attachment; filename*=UTF-8''${downloadName}` : "inline",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
