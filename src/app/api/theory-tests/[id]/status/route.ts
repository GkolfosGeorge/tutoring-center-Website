import { NextRequest, NextResponse } from "next/server";
import { authorizePdf } from "@/lib/theoryTest/access";
import { requestPdf } from "@/lib/theoryTest/pdf";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { test, variant, error } = await authorizePdf(id, req.nextUrl.searchParams.get("v"));
  if (error) return error;
  return NextResponse.json({ status: requestPdf(test.id, variant, req.nextUrl.searchParams.has("retry")) });
}
