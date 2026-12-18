import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { clientMailMissing, sendClientEmail } from "@/lib/crm/mail";
import { correspondenceThread, newId, prepareClientEmail } from "@/lib/crm/logic";
import { loadClientBundle, recordClientLetter } from "@/lib/crm/repository";

interface Params { params: Promise<{ id: string }> }

export const dynamic = "force-dynamic";

/** Emails sent to this client, plus booking enquiries already stored for them. */
export async function GET(req: NextRequest, { params }: Params) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response!;
  const { id } = await params;
  const bundle = await loadClientBundle(id);
  if (!bundle) return NextResponse.json({ error: "Client not found" }, { status: 404 });
  const missing = clientMailMissing();
  return NextResponse.json({
    email: bundle.client.email,
    mailConfigured: missing.length === 0,
    missing,
    items: correspondenceThread(bundle.doc, bundle.bookings),
  });
}

/** Sends only to the open client's stored email, and only after an explicit review. */
export async function POST(req: NextRequest, { params }: Params) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response!;
  const { id } = await params;
  const payload = await req.json().catch(() => null);
  const bundle = await loadClientBundle(id);
  if (!bundle) return NextResponse.json({ error: "Client not found" }, { status: 404 });

  const prepared = prepareClientEmail({
    confirm: payload?.confirm === true,
    subject: typeof payload?.subject === "string" ? payload.subject : "",
    body: typeof payload?.body === "string" ? payload.body : "",
    clientEmail: bundle.client.email,
  });
  if (!prepared.ok) return NextResponse.json({ error: prepared.error }, { status: 400 });

  const orderId = typeof payload?.orderId === "string" && bundle.doc.orders.some((order) => order.id === payload.orderId)
    ? payload.orderId
    : null;

  const sent = await sendClientEmail({ to: prepared.to, subject: prepared.subject, body: prepared.body });
  if (!sent.sent) {
    return NextResponse.json({
      sent: false,
      error: `This email was not sent. Mail needs ${sent.missing.join(" and ")} set in the hosting environment. Nothing was delivered to the client.`,
      missing: sent.missing,
    }, { status: 503 });
  }

  const letter = {
    id: newId(),
    at: new Date().toISOString(),
    to: prepared.to,
    subject: prepared.subject,
    body: prepared.body,
    orderId,
  };
  await recordClientLetter(id, letter, auth.email || "admin");
  return NextResponse.json({ sent: true, to: prepared.to, letter });
}
