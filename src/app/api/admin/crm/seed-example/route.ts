import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { seedExampleClient } from "@/lib/crm/repository";

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response!;
  try {
    const client = await seedExampleClient(auth.email || "admin");
    return NextResponse.json({ client });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
