import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { allocateOrderReference, loadClientBundle, orderReferenceInUse, upsertOrder } from "@/lib/crm/repository";
import { exportOrderWorkbook, importOrderWorkbook } from "@/lib/crm/excel";
import { createOrder, newId, type Order } from "@/lib/crm/logic";
import { normalizeNumber } from "@/lib/crm/numbering";
import { measurementParts, styleFields } from "@/lib/crm/catalogue";

interface Params { params: Promise<{ id: string; orderId: string }> }

export async function GET(req: NextRequest, { params }: Params) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response!;
  const { id, orderId } = await params;
  const bundle = await loadClientBundle(id);
  if (!bundle) return NextResponse.json({ error: "Client not found" }, { status: 404 });
  const order = bundle.doc.orders.find((item) => item.id === orderId);
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  const buffer = await exportOrderWorkbook(order, {
    name: `${bundle.client.first_name} ${bundle.client.last_name ?? ""}`.trim(),
    height: bundle.client.height_cm != null ? String(bundle.client.height_cm) : "",
    weight: bundle.client.weight_kg != null ? String(bundle.client.weight_kg) : "",
    customerCode: bundle.doc.customerCode,
    gender: bundle.doc.gender,
  });
  const filename = `janks-${order.type}-${order.orderNo || order.id.slice(0, 8)}.xlsx`;
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}

export async function POST(req: NextRequest, { params }: Params) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response!;
  const { id, orderId } = await params;
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose an Excel file" }, { status: 400 });

  try {
    const bundle = await loadClientBundle(id);
    if (!bundle) return NextResponse.json({ error: "Client not found" }, { status: 404 });
    const imported = await importOrderWorkbook(Buffer.from(await file.arrayBuffer()));
    const base = orderId === "new"
      ? createOrder({
          type: imported.type,
          unit: bundle.doc.unitPreference,
          fields: styleFields(imported.type),
          measurementGroups: measurementParts(imported.type),
          isExample: bundle.doc.isExample,
        })
      : bundle.doc.orders.find((order) => order.id === orderId);
    if (!base) return NextResponse.json({ error: "Order not found" }, { status: 404 });

    const importedNo = normalizeNumber(imported.orderNo);
    const keptNo = importedNo || normalizeNumber(base.orderNo);
    const orderNo = keptNo && !(await orderReferenceInUse(keptNo, orderId === "new" ? undefined : base.id))
      ? keptNo
      : await allocateOrderReference();
    const order: Order = {
      ...base,
      type: imported.type,
      orderNo,
      orderDate: imported.orderDate || base.orderDate,
      deliveryDate: imported.deliveryDate || base.deliveryDate,
      header: { ...base.header, ...imported.header },
      style: { ...base.style, ...imported.style },
      measurements: imported.measurements,
      bodyShape: Object.keys(imported.bodyShape).length ? imported.bodyShape : base.bodyShape,
      monogram: imported.monogram.content || imported.monogram.position ? imported.monogram : base.monogram,
      specialRequirements: imported.specialRequirements || base.specialRequirements,
      signOff: imported.signOff,
      id: orderId === "new" ? newId() : base.id,
      updatedAt: new Date().toISOString(),
    };
    await upsertOrder(id, order, auth.email || "admin");
    return NextResponse.json({ order });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
