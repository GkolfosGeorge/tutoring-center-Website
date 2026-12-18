import { NextRequest, NextResponse } from "next/server";
import { readFile } from "fs/promises";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { examFilePath, mimeFor } from "@/lib/uploadStorage";

// Τα PDF εκφωνήσεων/λύσεων διαγωνισμάτων — μόνο για ADMIN (οι μαθητές δεν τα βλέπουν στο UI).
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session || (session.user as any).role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const type = new URL(req.url).searchParams.get("type");
  if (type !== "ekfoniseis" && type !== "lyseis") {
    return NextResponse.json({ error: "Invalid type" }, { status: 400 });
  }

  const exam = await prisma.exam.findUnique({ where: { id }, select: { ekfoniseisPath: true, lyseisPath: true } });
  const stored = type === "ekfoniseis" ? exam?.ekfoniseisPath : exam?.lyseisPath;
  if (!stored) return NextResponse.json({ error: "Not found" }, { status: 404 });

  let buffer: Buffer;
  try {
    buffer = await readFile(examFilePath(stored));
  } catch {
    return NextResponse.json({ error: "Το αρχείο δεν βρέθηκε στον δίσκο" }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": mimeFor(stored),
      "Content-Disposition": "inline",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
