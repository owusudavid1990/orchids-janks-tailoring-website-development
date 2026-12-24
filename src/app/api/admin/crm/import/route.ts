import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { allocateOrderReference, createClientRecord, listWorkspace, orderReferenceInUse, upsertOrder } from "@/lib/crm/repository";
import { importOrderWorkbook } from "@/lib/crm/excel";
import { createOrder, documentFromProfile, newId } from "@/lib/crm/logic";
import { normalizeNumber } from "@/lib/crm/numbering";
import { measurementParts, styleFields } from "@/lib/crm/catalogue";

/** Opens a filled factory workbook as a client and an order. Blank templates create an empty draft. */
export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response!;
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  const clientId = typeof form?.get("clientId") === "string" ? String(form?.get("clientId")) : "";
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose an Excel file" }, { status: 400 });

  try {
    const imported = await importOrderWorkbook(Buffer.from(await file.arrayBuffer()));
    let id = clientId;
    if (!id) {
      const [first, ...rest] = (imported.name || "Imported client").split(/\s+/);
      const workspace = await listWorkspace();
      const existing = workspace.clients.find((client) =>
        `${client.firstName} ${client.lastName ?? ""}`.trim().toLowerCase() === imported.name.trim().toLowerCase()
      );
      if (existing) id = existing.id;
      else {
        const doc = documentFromProfile(null).doc;
        doc.customerCode = imported.customerCode;
        if (imported.gender) doc.gender = imported.gender as typeof doc.gender;
        const created = await createClientRecord({
          first_name: first || "Imported",
          last_name: rest.join(" "),
          doc,
        }, auth.email || "admin");
        id = created.id;
      }
    }

    const order = createOrder({
      type: imported.type,
      unit: "cm",
      fields: styleFields(imported.type),
      measurementGroups: measurementParts(imported.type),
    });
    order.id = newId();
    const importedNo = normalizeNumber(imported.orderNo);
    order.orderNo = importedNo && !(await orderReferenceInUse(importedNo))
      ? importedNo
      : await allocateOrderReference();
    order.orderDate = imported.orderDate || order.orderDate;
    order.deliveryDate = imported.deliveryDate;
    order.header = { ...order.header, ...imported.header };
    order.style = { ...order.style, ...imported.style };
    order.measurements = imported.measurements;
    order.bodyShape = imported.bodyShape;
    order.monogram = imported.monogram.font ? imported.monogram : order.monogram;
    order.specialRequirements = imported.specialRequirements;
    order.signOff = imported.signOff;
    await upsertOrder(id, order, auth.email || "admin");
    return NextResponse.json({ clientId: id, order });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
