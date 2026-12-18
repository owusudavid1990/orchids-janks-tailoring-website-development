import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { readClientMailbox } from "@/lib/crm/inbox";
import { sendClientEmail } from "@/lib/crm/mail";
import { bookingsForClient, correspondenceThread, newId, prepareClientEmail } from "@/lib/crm/logic";
import { loadClientBundle, recordClientLetter } from "@/lib/crm/repository";

interface Params { params: Promise<{ id: string }> }

export const dynamic = "force-dynamic";
export const maxDuration = 30;

/** Emails sent to this client, plus booking enquiries already stored for them. */
export async function GET(req: NextRequest, { params }: Params) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response!;
  const { id } = await params;
  const bundle = await loadClientBundle(id);
  if (!bundle) return NextResponse.json({ error: "Client not found" }, { status: 404 });
  const inbox = await readClientMailbox(bundle.client.email);
  const bookings = bookingsForClient(
    { email: bundle.client.email, phone: bundle.client.phone, links: bundle.doc.bookingLinks ?? [] },
    bundle.bookings,
  ).map((match) => match.booking);
  return NextResponse.json({
    email: bundle.client.email,
    inbox: { state: inbox.state, note: inbox.note ?? null },
    items: correspondenceThread(bundle.doc, bookings, inbox.messages, bundle.client.email, process.env.SMTP_USER),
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
      error: "This email was not sent. Nothing was delivered to the client.",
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
