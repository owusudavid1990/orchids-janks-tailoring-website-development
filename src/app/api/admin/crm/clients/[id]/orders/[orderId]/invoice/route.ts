import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { buildInvoicePdf } from "@/lib/crm/invoice-document";
import {
  invoicePdfFilename,
  invoiceSource,
  parseInvoiceForm,
  resolveInvoiceForm,
  type InvoiceParty,
} from "@/lib/crm/invoice";
import {
  allocateInvoiceNumber,
  ensureOrderInvoiceNumber,
  invoiceNumberInUse,
  loadClientBundle,
  saveOrderInvoice,
} from "@/lib/crm/repository";
import { normalizeNumber } from "@/lib/crm/numbering";

interface Params { params: Promise<{ id: string; orderId: string }> }

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function partyFor(bundle: NonNullable<Awaited<ReturnType<typeof loadClientBundle>>>): InvoiceParty {
  return {
    name: `${bundle.client.first_name} ${bundle.client.last_name ?? ""}`.trim(),
    phone: bundle.client.phone,
    email: bundle.client.email,
  };
}

function notFound(message: string) {
  const status = message === "Client not found" || message === "Order not found" ? 404 : 500;
  return NextResponse.json({ error: message }, { status });
}

async function openedInvoice(clientId: string, orderId: string, email: string) {
  await ensureOrderInvoiceNumber(clientId, orderId, email);
  const bundle = await loadClientBundle(clientId);
  if (!bundle) throw new Error("Client not found");
  const order = bundle.doc.orders.find((item) => item.id === orderId);
  if (!order) throw new Error("Order not found");
  const party = partyFor(bundle);
  return { bundle, order, party, form: resolveInvoiceForm(order, party) };
}

/** The invoice for one order. Admin only. Nothing is emailed. */
export async function GET(req: NextRequest, { params }: Params) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response!;

  const { id, orderId } = await params;
  try {
    const opened = await openedInvoice(id, orderId, auth.email || "admin");
    if (req.nextUrl.searchParams.get("file") !== "pdf") {
      return NextResponse.json({
        client: opened.bundle.client,
        order: opened.order,
        invoice: opened.form,
        source: invoiceSource(opened.order, opened.party),
      });
    }

    const body = await buildInvoicePdf(opened.form);
    const filename = invoicePdfFilename(opened.form);
    const download = req.nextUrl.searchParams.get("download") === "1";
    return new NextResponse(new Uint8Array(body), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${filename}"`,
        "Content-Length": String(body.length),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  } catch (err) {
    return notFound(err instanceof Error ? err.message : String(err));
  }
}

/** Save or clear the invoice stored on this order. Does not change the client, the order number, or the payment. */
export async function PUT(req: NextRequest, { params }: Params) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response!;

  const { id, orderId } = await params;
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Missing invoice details" }, { status: 400 });
  }

  const invoice = body.reset === true ? null : parseInvoiceForm(body.invoice);
  if (body.reset !== true && !invoice) {
    return NextResponse.json({ error: "Missing invoice details" }, { status: 400 });
  }

  try {
    if (invoice) {
      const reserved = await ensureOrderInvoiceNumber(id, orderId, auth.email || "admin");
      invoice.invoiceNumber = normalizeNumber(invoice.invoiceNumber)
        || normalizeNumber(reserved.invoiceNo)
        || await allocateInvoiceNumber();
      if (await invoiceNumberInUse(invoice.invoiceNumber, orderId)) {
        return NextResponse.json({ error: "That invoice number is already in use" }, { status: 409 });
      }
      if (!normalizeNumber(invoice.orderReference)) invoice.orderReference = reserved.orderNo;
    }
    const order = await saveOrderInvoice(id, orderId, invoice, auth.email || "admin");
    const bundle = await loadClientBundle(id);
    if (!bundle) return NextResponse.json({ error: "Client not found" }, { status: 404 });
    const party = partyFor(bundle);
    const saved = bundle.doc.orders.find((item) => item.id === orderId) ?? order;
    return NextResponse.json({
      order: saved,
      invoice: resolveInvoiceForm(saved, party),
      source: invoiceSource(saved, party),
    });
  } catch (err) {
    return notFound(err instanceof Error ? err.message : String(err));
  }
}
