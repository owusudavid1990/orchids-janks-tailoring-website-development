import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { readClientMailbox } from "@/lib/crm/inbox";
import { readClientMailAttachments, sendClientEmail, type ClientMailAttachment } from "@/lib/crm/mail";
import { bookingsForClient, correspondenceThread, newId, prepareClientEmail } from "@/lib/crm/logic";
import { fixtureEnabled, loadClientBundle, recordClientLetter } from "@/lib/crm/repository";

interface Params { params: Promise<{ id: string }> }

export const dynamic = "force-dynamic";
export const maxDuration = 60;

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

async function readSendPayload(req: NextRequest): Promise<{
  confirm: boolean;
  subject: string;
  body: string;
  orderId: string | null;
  files: File[];
} | { error: string }> {
  const contentType = req.headers.get("content-type") ?? "";
  if (contentType.includes("multipart/form-data")) {
    const form = await req.formData().catch(() => null);
    if (!form) return { error: "The email could not be read." };
    const files = form.getAll("attachments").filter((item): item is File => item instanceof File && item.size >= 0 && item.name !== "");
    return {
      confirm: form.get("confirm") === "true",
      subject: typeof form.get("subject") === "string" ? String(form.get("subject")) : "",
      body: typeof form.get("body") === "string" ? String(form.get("body")) : "",
      orderId: typeof form.get("orderId") === "string" && String(form.get("orderId")).trim() ? String(form.get("orderId")) : null,
      files,
    };
  }

  const payload = await req.json().catch(() => null);
  return {
    confirm: payload?.confirm === true,
    subject: typeof payload?.subject === "string" ? payload.subject : "",
    body: typeof payload?.body === "string" ? payload.body : "",
    orderId: typeof payload?.orderId === "string" ? payload.orderId : null,
    files: [],
  };
}

/** Sends only to the open client's stored email, and only after an explicit review. */
export async function POST(req: NextRequest, { params }: Params) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response!;
  const { id } = await params;
  const payload = await readSendPayload(req);
  if ("error" in payload) return NextResponse.json({ error: payload.error }, { status: 400 });
  const bundle = await loadClientBundle(id);
  if (!bundle) return NextResponse.json({ error: "Client not found" }, { status: 404 });

  const prepared = prepareClientEmail({
    confirm: payload.confirm,
    subject: payload.subject,
    body: payload.body,
    clientEmail: bundle.client.email,
  });
  if (!prepared.ok) return NextResponse.json({ error: prepared.error }, { status: 400 });

  let attachments: ClientMailAttachment[] = [];
  if (payload.files.length > 0) {
    const read = await readClientMailAttachments(payload.files);
    if (!read.ok) return NextResponse.json({ error: read.error }, { status: 400 });
    attachments = read.attachments;
  }

  const orderId = payload.orderId && bundle.doc.orders.some((order) => order.id === payload.orderId)
    ? payload.orderId
    : null;

  // Local fixture checks must not deliver mail, including mail with attachments.
  if (fixtureEnabled()) {
    return NextResponse.json({
      sent: false,
      error: "This local fixture does not send email.",
    }, { status: 503 });
  }

  const sent = await sendClientEmail({
    to: prepared.to,
    subject: prepared.subject,
    body: prepared.body,
    attachments,
  });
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
