import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { bookingIndex } from "@/lib/crm/repository";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response!;
  try {
    const links = await bookingIndex();
    return NextResponse.json({ links });
  } catch (err) {
    return NextResponse.json({ links: [], error: String(err) });
  }
}
