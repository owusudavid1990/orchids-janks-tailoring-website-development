import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { archiveClientRecord, ensureClientOrderReferences, loadClientBundle, saveClientDetails } from "@/lib/crm/repository";
import { bookingsForClient, type CrmDocument } from "@/lib/crm/logic";
import { persistDecimal } from "@/lib/crm/decimal";

interface Params { params: Promise<{ id: string }> }

export async function GET(req: NextRequest, { params }: Params) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response!;
  const { id } = await params;
  try {
    const bundle = await loadClientBundle(id);
    if (!bundle) return NextResponse.json({ error: "Client not found" }, { status: 404 });
    const ensured = await ensureClientOrderReferences(id, auth.email || "admin");
    if (ensured) bundle.doc = ensured;
    const matches = bookingsForClient(
      { email: bundle.client.email, phone: bundle.client.phone, links: bundle.doc.bookingLinks },
      bundle.bookings
    );
    return NextResponse.json({
      client: bundle.client,
      doc: bundle.doc,
      legacy: bundle.legacy,
      photos: bundle.photos,
      bookings: matches.map((match) => ({ ...match.booking, linked: match.linked })),
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response!;
  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!body?.doc || body.doc.crmVersion !== 2) {
    return NextResponse.json({ error: "Missing client record" }, { status: 400 });
  }
  try {
    const client = await saveClientDetails(id, {
      first_name: typeof body.first_name === "string" ? body.first_name.trim() : undefined,
      last_name: typeof body.last_name === "string" ? body.last_name.trim() : undefined,
      email: typeof body.email === "string" ? body.email.trim().toLowerCase() : undefined,
      phone: typeof body.phone === "string" ? body.phone.trim() : undefined,
      height_cm: body.height_cm === null ? null : persistDecimal(body.height_cm, "measure") ?? (typeof body.height_cm === "number" || typeof body.height_cm === "string" ? null : undefined),
      weight_kg: body.weight_kg === null ? null : persistDecimal(body.weight_kg, "measure") ?? (typeof body.weight_kg === "number" || typeof body.weight_kg === "string" ? null : undefined),
      notes: typeof body.notes === "string" ? body.notes : undefined,
      doc: body.doc as CrmDocument,
    }, auth.email || "admin");
    return NextResponse.json({ client });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response!;
  const { id } = await params;
  try {
    await archiveClientRecord(id);
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
