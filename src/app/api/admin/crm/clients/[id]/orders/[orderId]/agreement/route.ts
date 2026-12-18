import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { AGREEMENT_FILES, agreementReadiness, type AgreementFileKind } from "@/lib/crm/logic";
import { loadClientBundle } from "@/lib/crm/repository";

interface Params { params: Promise<{ id: string; orderId: string }> }

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ROOT = path.join(process.cwd(), "src/data/admin-documents");

function kindOf(value: string | null): AgreementFileKind | null {
  if (value === "pdf" || value === "docx") return value;
  return null;
}

/** The approved agreement, for one order, at any point in that order. Admin only. */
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

  const download = req.nextUrl.searchParams.get("download") === "1" || kind === "docx";
  const body = fs.readFileSync(file);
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
