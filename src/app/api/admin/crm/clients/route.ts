import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { createClientRecord, listWorkspace } from "@/lib/crm/repository";
import { documentFromProfile } from "@/lib/crm/logic";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response!;

  const workspace = await listWorkspace();
  const search = (req.nextUrl.searchParams.get("q") ?? "").trim().toLowerCase();
  const type = req.nextUrl.searchParams.get("type") ?? "";
  const status = req.nextUrl.searchParams.get("status") ?? "";
  const from = req.nextUrl.searchParams.get("from") ?? "";
  const to = req.nextUrl.searchParams.get("to") ?? "";

  const clients = workspace.clients.filter((client) => {
    if (search) {
      const haystack = [
        client.firstName,
        client.lastName,
        client.email,
        client.phone,
        client.customerCode,
        ...client.orders.map((order) => order.orderNo),
        ...client.orders.flatMap((order) => []),
      ].join(" ").toLowerCase();
      if (!haystack.includes(search)) return false;
    }
    if (type && !client.orders.some((order) => order.type === type)) return false;
    if (status && !client.orders.some((order) => order.status === status)) return false;
    if (from && !client.orders.some((order) => order.deliveryDate && order.deliveryDate >= from)) return false;
    if (to && !client.orders.some((order) => order.deliveryDate && order.deliveryDate <= to)) return false;
    return true;
  });

  return NextResponse.json({ clients, reminders: workspace.reminders, error: workspace.error, mailConfigured: Boolean(process.env.SMTP_USER && process.env.SMTP_PASS) });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response!;
  const body = await req.json().catch(() => null);
  const firstName = typeof body?.first_name === "string" ? body.first_name.trim() : "";
  if (!firstName) return NextResponse.json({ error: "A name is required" }, { status: 400 });

  try {
    const doc = documentFromProfile(null).doc;
    if (typeof body.customer_code === "string") doc.customerCode = body.customer_code.trim();
    if (typeof body.address === "string") doc.address = body.address.trim();
    if (body.unit_preference === "inch" || body.unit_preference === "cm") doc.unitPreference = body.unit_preference;
    if (["male", "female", "other", "unspecified", ""].includes(body.gender)) doc.gender = body.gender;
    const client = await createClientRecord({
      first_name: firstName,
      last_name: typeof body.last_name === "string" ? body.last_name.trim() : undefined,
      email: typeof body.email === "string" ? body.email.trim().toLowerCase() : undefined,
      phone: typeof body.phone === "string" ? body.phone.trim() : undefined,
      notes: typeof body.notes === "string" ? body.notes.trim() : undefined,
      doc,
    }, auth.email || "admin");
    return NextResponse.json({ client });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
