import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { linkBooking, unlinkBooking } from "@/lib/crm/repository";

interface Params { params: Promise<{ id: string }> }

export async function POST(req: NextRequest, { params }: Params) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response!;
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const bookingId = typeof body?.bookingId === "string" ? body.bookingId : "";
  if (!bookingId) return NextResponse.json({ error: "Missing booking" }, { status: 400 });
  try {
    if (body?.unlink) await unlinkBooking(id, bookingId, auth.email || "admin");
    else await linkBooking(id, bookingId, typeof body?.orderId === "string" ? body.orderId : undefined, auth.email || "admin");
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
