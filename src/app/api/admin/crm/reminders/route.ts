import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { dismissReminder } from "@/lib/crm/repository";

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response!;
  const body = await req.json().catch(() => null);
  const clientId = typeof body?.clientId === "string" ? body.clientId : "";
  const key = typeof body?.key === "string" ? body.key : "";
  if (!clientId || !key) return NextResponse.json({ error: "Missing reminder" }, { status: 400 });
  try {
    await dismissReminder(clientId, key, auth.email || "admin");
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
