import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { allocateOrderReference, loadClientBundle, orderReferenceInUse, upsertOrder } from "@/lib/crm/repository";
import { createOrder, missingRequirements, type Order, type OrderType } from "@/lib/crm/logic";
import { keepOrAssign, normalizeNumber } from "@/lib/crm/numbering";
import { measurementParts, styleFields } from "@/lib/crm/catalogue";

interface Params { params: Promise<{ id: string }> }

export async function POST(req: NextRequest, { params }: Params) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response!;
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const type = body?.type as OrderType;
  if (type !== "suit" && type !== "shirt" && type !== "coat") {
    return NextResponse.json({ error: "Choose a suit, shirt or coat" }, { status: 400 });
  }

  try {
    const bundle = await loadClientBundle(id);
    if (!bundle) return NextResponse.json({ error: "Client not found" }, { status: 404 });
    const order = createOrder({
      type,
      unit: bundle.doc.unitPreference || "cm",
      fields: styleFields(type),
      measurementGroups: measurementParts(type),
      bodyShape: bundle.doc.bodyShape,
      measurements: bundle.doc.measurements,
      isExample: bundle.doc.isExample,
    });
    if (body.order && body.order.type === type) {
      Object.assign(order, body.order, { id: order.id, type, isExample: bundle.doc.isExample });
    }
    const requested = normalizeNumber(order.orderNo);
    if (requested && await orderReferenceInUse(requested)) {
      return NextResponse.json({ error: "That order reference is already in use" }, { status: 409 });
    }
    order.orderNo = keepOrAssign(requested, () => "");
    if (!order.orderNo) order.orderNo = await allocateOrderReference();
    await upsertOrder(id, order, auth.email || "admin");
    if (await orderReferenceInUse(order.orderNo, order.id)) {
      order.orderNo = await allocateOrderReference();
      await upsertOrder(id, order, auth.email || "admin");
    }
    return NextResponse.json({ order });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export function assertOrderReady(order: Order, customerName: string): string | null {
  if (order.status === "draft" || order.status === "cancelled") return null;
  const missing = missingRequirements(order, customerName);
  return missing.length ? `Still needed: ${missing.join(", ")}` : null;
}
