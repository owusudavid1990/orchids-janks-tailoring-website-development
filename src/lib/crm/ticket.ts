import { bodyFields, findOption, garmentFields, isMonogramField, patternAdjustments, styleFields } from "@/lib/crm/catalogue";
import { orderBalance, statusLabel, styleList, type Order } from "@/lib/crm/logic";

export interface TicketRow {
  section: string;
  label: string;
  english: string;
  chinese: string;
}

export interface TicketModel {
  title: string;
  destination: string;
  rows: TicketRow[];
  adjustments: { label: string; purpose: string; value: string }[];
}

const GROUPS: Record<Order["type"], { id: string; title: string }[]> = {
  suit: [
    { id: "jacket", title: "Jacket" },
    { id: "trousers", title: "Trousers" },
    { id: "vest", title: "Vest" },
  ],
  shirt: [{ id: "shirt", title: "Shirt" }],
  coat: [{ id: "jacket", title: "Coat" }],
};

function headerRows(order: Order, clientName: string): TicketRow[] {
  const h = order.header;
  const rows: [string, string][] = [
    ["Customer", clientName],
    ["Order number", order.orderNo],
    ["Order date", order.orderDate],
    ["Delivery date", order.deliveryDate],
    ["Status", statusLabel(order.status)],
  ];
  const labels: Record<string, string> = {
    jacketQty: "Jacket quantity",
    pantsQty: "Trousers quantity",
    vestQty: "Vest quantity",
    quantity: "Quantity",
    jacketFabricCode: "Fabric code",
    fabricCode: "Fabric code",
    pantsFabric: "Trousers fabric",
    liningCode: "Lining code",
    jacketButtons: "Buttons",
    buttonCode: "Button code",
    pantsButtons: "Trousers buttons",
    vestFabricCode: "Vest fabric",
    vestLiningCode: "Vest lining",
    backMaterialCode: "Vest back material",
    vestButtons: "Vest buttons",
    collarFused: "Collar fused",
    contrastFabricCode: "Contrast fabric",
    collarLength: "Collar length",
    customerCode: "Customer code",
    tuxedoSatinColor: "Satin colour",
    lapelButtonholeColor: "Lapel buttonhole colour",
  };
  for (const [key, label] of Object.entries(labels)) {
    if (h[key]) rows.push([label, h[key]]);
  }
  return rows.filter(([, value]) => value.trim()).map(([label, english]) => ({
    section: "Order",
    label,
    english,
    chinese: english,
  }));
}

export function buildTicket(order: Order, clientName: string): TicketModel {
  const rows = headerRows(order, clientName);
  for (const group of GROUPS[order.type]) {
    for (const field of garmentFields(order.type, group.id).filter((field) => !isMonogramField(field.id))) {
      for (const value of styleList(order.style[field.id])) {
        const option = findOption(field, value);
        rows.push({
          section: group.title,
          label: field.label,
          english: option?.label || value,
          chinese: option?.zh || value,
        });
      }
    }
  }

  for (const field of styleFields(order.type).filter((field) => /monogram|font/i.test(field.id))) {
    for (const value of styleList(order.style[field.id])) {
      const option = findOption(field, value);
      rows.push({
        section: "Monogram",
        label: field.label,
        english: option?.label || value,
        chinese: option?.zh || value,
      });
    }
  }
  if (order.monogram.content) {
    rows.push({ section: "Monogram", label: "Content", english: order.monogram.content, chinese: order.monogram.content });
  }
  if (order.monogram.color) {
    rows.push({ section: "Monogram", label: "Colour", english: order.monogram.color, chinese: order.monogram.color });
  }
  if (order.monogram.font) {
    rows.push({ section: "Monogram", label: "Font", english: order.monogram.font, chinese: order.monogram.font });
  }
  if (order.monogram.position && !rows.some((row) => row.section === "Monogram" && /position/i.test(row.label))) {
    rows.push({ section: "Monogram", label: "Position", english: order.monogram.position, chinese: order.monogram.position });
  }

  for (const [group, block] of Object.entries(order.measurements)) {
    for (const point of block.points) {
      if (point.body == null && point.finished == null) continue;
      rows.push({
        section: `${group} measurements`,
        label: point.part,
        english: `Body ${point.body ?? "—"} / Finished ${point.finished ?? "—"} ${block.unit}`,
        chinese: `净 ${point.body ?? "—"} / 成衣 ${point.finished ?? "—"} ${block.unit}`,
      });
    }
  }

  if (order.type !== "shirt") {
    for (const field of bodyFields(order.type)) {
      const value = order.bodyShape[field.id];
      if (!value) continue;
      const option = findOption(field, value);
      rows.push({
        section: "Body shape",
        label: field.label,
        english: option?.label || value,
        chinese: option?.zh || value,
      });
    }
  }

  if (order.specialRequirements.trim()) {
    rows.push({
      section: "Notes",
      label: "Special requirements",
      english: order.specialRequirements.trim(),
      chinese: order.specialRequirements.trim(),
    });
  }

  const catalogueAdjustments = patternAdjustments();
  const adjustments = order.patternAdjustments
    .filter((item) => item.value)
    .map((item) => {
      const known = catalogueAdjustments.find((entry) => entry.id === item.id);
      return {
        label: known?.field_zh || item.id,
        purpose: known?.purpose_zh || "",
        value: item.value,
      };
    });

  const balance = orderBalance(order.payment, order.invoice?.amountPaid);
  if (order.payment.price != null) {
    rows.push({
      section: "Atelier",
      label: "Price",
      english: `£${order.payment.price} · deposit £${order.payment.deposit ?? 0} · balance £${balance ?? 0}`,
      chinese: "",
    });
  }

  return {
    title: "JANKS production ticket",
    destination: "LightWay",
    rows,
    adjustments,
  };
}
