import { readFile } from "node:fs/promises";
import { NextRequest, NextResponse } from "next/server";
import { authorizePdf } from "@/lib/theoryTest/access";
import { pdfPath, requestPdf } from "@/lib/theoryTest/pdf";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { test, variant, error } = await authorizePdf(id, req.nextUrl.searchParams.get("v"));
  if (error) return error;

  const status = requestPdf(test.id, variant);
  if (status !== "ready") {
    return NextResponse.json({ status }, { status: status === "failed" ? 500 : 202 });
  }
  const file = await readFile(pdfPath(test.id, variant));
  return new NextResponse(new Uint8Array(file), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${test.code}${variant === "lyseis" ? "-lyseis" : ""}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
