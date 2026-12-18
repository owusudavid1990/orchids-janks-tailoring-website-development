import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { fillAgreementDocx, fillAgreementPdf } from "@/lib/crm/agreement-document";
import {
  AGREEMENT_FILES,
  agreementReadiness,
  agreementSource,
  parseAgreementForm,
  resolveAgreementForm,
  type AgreementFileKind,
  type AgreementParty,
} from "@/lib/crm/logic";
import { loadClientBundle, saveOrderAgreement } from "@/lib/crm/repository";

interface Params { params: Promise<{ id: string; orderId: string }> }

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ROOT = path.join(process.cwd(), "src/data/admin-documents");

function kindOf(value: string | null): AgreementFileKind | null {
  if (value === "pdf" || value === "docx") return value;
  return null;
}

function partyFor(bundle: NonNullable<Awaited<ReturnType<typeof loadClientBundle>>>): AgreementParty {
  return {
    name: `${bundle.client.first_name} ${bundle.client.last_name ?? ""}`.trim(),
    phone: bundle.client.phone,
    email: bundle.client.email,
    address: bundle.doc.address ?? "",
  };
}

function notFound(message: string) {
  const status = message === "Client not found" || message === "Order not found" ? 404 : 500;
  return NextResponse.json({ error: message }, { status });
}

/** The approved agreement for one order, with that order's party lines filled in. Admin only. Nothing is emailed. */
export async function GET(req: NextRequest, { params }: Params) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response!;

  const kind = kindOf(req.nextUrl.searchParams.get("file"));
  if (!kind) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { id, orderId } = await params;
  const bundle = await loadClientBundle(id);
  if (!bundle) return NextResponse.json({ error: "Client not found" }, { status: 404 });
  const order = bundle.doc.orders.find((item) => item.id === orderId);
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  const readiness = agreementReadiness(order);
  if (!readiness.ready) {
    return NextResponse.json(
      { error: readiness.reason, missing: readiness.missing },
      { status: 403 }
    );
  }

  const spec = AGREEMENT_FILES[kind];
  const file = path.resolve(ROOT, spec.filename);
  if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const form = resolveAgreementForm(order, partyFor(bundle));
  const template = fs.readFileSync(file);
  const body = kind === "pdf" ? await fillAgreementPdf(template, form) : await fillAgreementDocx(template, form);
  const download = req.nextUrl.searchParams.get("download") === "1" || kind === "docx";
  return new NextResponse(new Uint8Array(body), {
    headers: {
      "Content-Type": spec.contentType,
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${spec.filename}"`,
      "Content-Length": String(body.length),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

/** Save or clear the party lines stored on this order. Does not change the client or the order number, and does not send the agreement. */
export async function PUT(req: NextRequest, { params }: Params) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response!;

  const { id, orderId } = await params;
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Missing agreement details" }, { status: 400 });
  }

  const agreement = body.reset === true ? null : parseAgreementForm(body.agreement);
  if (body.reset !== true && !agreement) {
    return NextResponse.json({ error: "Missing agreement details" }, { status: 400 });
  }

  try {
    const order = await saveOrderAgreement(id, orderId, agreement, auth.email || "admin");
    const bundle = await loadClientBundle(id);
    if (!bundle) return NextResponse.json({ error: "Client not found" }, { status: 404 });
    const party = partyFor(bundle);
    return NextResponse.json({
      order,
      agreement: resolveAgreementForm(order, party),
      source: agreementSource(order, party),
    });
  } catch (err) {
    return notFound(err instanceof Error ? err.message : String(err));
  }
}
