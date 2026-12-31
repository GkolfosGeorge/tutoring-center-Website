import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { publishBank, PublishError } from "@/lib/questionBank/store";

// POST { snapshot, confirmRemovals } — δημοσίευση όσων βρίσκονται σε αναμονή (όλα ή τίποτα).
// Η τράπεζα δεν είναι δεδομένο εκπαιδευτικού έτους, άρα χωρίς getWritableYear().
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session || (session.user as any).role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { snapshot, confirmRemovals } = await req.json().catch(() => ({}));
  if (typeof snapshot !== "string") {
    return NextResponse.json({ error: "Μη έγκυρο αίτημα" }, { status: 400 });
  }

  try {
    return NextResponse.json(await publishBank(snapshot, confirmRemovals === true));
  } catch (e) {
    if (e instanceof PublishError) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error("Αποτυχία δημοσίευσης τράπεζας", e);
    return NextResponse.json({ error: "Η δημοσίευση απέτυχε. Δεν άλλαξε τίποτα." }, { status: 500 });
  }
}
