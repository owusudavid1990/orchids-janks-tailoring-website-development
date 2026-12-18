import { measurementParts, styleFields } from "@/lib/crm/catalogue";
import {
  createOrder,
  emptyDocument,
  londonToday,
  addDays,
  type CrmDocument,
  type Order,
} from "@/lib/crm/logic";

export const TRIAL_EMAIL = "nketia53@gmail.com";
export const EXAMPLE_EMAIL = "example.james.hart@example.com";
export const EXAMPLE_NOTE = "EXAMPLE — not a real client. Invented for the atelier CRM. Safe to delete.";

/** A clearly fictional client with one suit and one shirt, using catalogue defaults. */
export function exampleDocument(now = new Date()): { client: { first_name: string; last_name: string; email: string; phone: string; height_cm: number; weight_kg: number; notes: string }; doc: CrmDocument } {
  const today = londonToday(now);
  const doc = emptyDocument();
  doc.isExample = true;
  doc.customerCode = "EX-1001";
  doc.gender = "male";
  doc.unitPreference = "cm";
  doc.address = "Example address, London";
  doc.bodyShape = {
    "Body Shape": "C-Athletic",
    Posture: "B-Regular",
    "Left Shoulder": "C-Slightly Sloping",
    Stomach: "B-Regular",
  };

  const suit = createOrder({
    type: "suit",
    unit: "cm",
    fields: styleFields("suit"),
    measurementGroups: measurementParts("suit"),
    bodyShape: doc.bodyShape,
    isExample: true,
    now,
  });
  suit.id = "example-suit-order";
  suit.orderNo = "EX-S-1001";
  suit.status = "in_production";
  suit.deliveryDate = addDays(today, 12);
  suit.header.jacketFabricCode = "EXAMPLE-NAVY-220";
  suit.header.liningCode = "EXAMPLE-CUPRO";
  suit.header.jacketButtons = "EXAMPLE-HORN-18";
  suit.header.pantsButtons = "EXAMPLE-HORN-18";
  suit.header.vestQty = "1";
  suit.monogram = { content: "JH", color: "Navy", font: "NO.1", position: suit.monogram.position };
  suit.specialRequirements = "EXAMPLE order. Please ignore in the workroom.";
  suit.payment = { currency: "GBP", price: 2450, deposit: 800, paidStatus: "deposit" };
  suit.timeline = [
    { id: "ex-consult", status: "consultation", at: addDays(today, -21), note: "EXAMPLE consultation" },
    { id: "ex-measured", status: "measured", at: addDays(today, -18), note: "EXAMPLE measurements" },
    { id: "ex-ordered", status: "ordered", at: addDays(today, -10), note: "EXAMPLE sent to the workroom" },
    { id: "ex-prod", status: "in_production", at: addDays(today, -7), note: "EXAMPLE in production" },
    { id: "ex-fit", status: "fitting_1", at: addDays(today, 5), note: "EXAMPLE first fitting" },
  ];
  fillExampleMeasurements(suit);

  const shirt = createOrder({
    type: "shirt",
    unit: "cm",
    fields: styleFields("shirt"),
    measurementGroups: measurementParts("shirt"),
    isExample: true,
    now,
  });
  shirt.id = "example-shirt-order";
  shirt.orderNo = "EX-SH-1002";
  shirt.status = "draft";
  shirt.header.fabricCode = "EXAMPLE-WHITE-120";
  shirt.header.quantity = "2";
  shirt.specialRequirements = "EXAMPLE shirt. Not a real order.";
  shirt.payment = { currency: "GBP", price: 320, deposit: null, paidStatus: "unpaid" };

  doc.orders = [suit, shirt];
  doc.measurements = suit.measurements;

  return {
    client: {
      first_name: "James",
      last_name: "Hart",
      email: EXAMPLE_EMAIL,
      phone: "07700 900123",
      height_cm: 182,
      weight_kg: 78,
      notes: EXAMPLE_NOTE,
    },
    doc,
  };
}

/**
 * Local fixture only. Uses the CEO's address so the Mail tab can be reviewed
 * without writing a production client. Measurements on the ready order are
 * sample numbers, not a recorded fitting.
 */
export function trialMailboxClient(now = new Date()): { id: string; client: { first_name: string; last_name: string; email: string; phone: string; height_cm: number | null; weight_kg: number | null; notes: string }; doc: CrmDocument } {
  const today = londonToday(now);
  const doc = emptyDocument();
  doc.customerCode = "TRIAL-NK";
  doc.gender = "male";
  doc.unitPreference = "cm";
  doc.address = "Not recorded on this fixture";

  const blocked = createOrder({
    type: "suit",
    unit: "cm",
    fields: styleFields("suit"),
    measurementGroups: measurementParts("suit"),
    isExample: false,
    now,
  });
  blocked.id = "trial-blocked";
  blocked.orderNo = "TRIAL-BLOCKED";
  blocked.status = "in_production";
  blocked.deliveryDate = addDays(today, 21);
  blocked.header.vestQty = "0";
  blocked.header.jacketFabricCode = "TRIAL-NAVY";
  blocked.header.liningCode = "TRIAL-CUPRO";
  blocked.header.jacketButtons = "TRIAL-HORN";

  const ready = createOrder({
    type: "suit",
    unit: "cm",
    fields: styleFields("suit"),
    measurementGroups: measurementParts("suit"),
    isExample: false,
    now,
  });
  ready.id = "trial-ready";
  ready.orderNo = "TRIAL-READY";
  ready.status = "ordered";
  ready.deliveryDate = addDays(today, 40);
  ready.header.vestQty = "0";
  ready.header.jacketFabricCode = "TRIAL-NAVY";
  ready.header.liningCode = "TRIAL-CUPRO";
  ready.header.jacketButtons = "TRIAL-HORN";
  for (const group of ["jacket", "trousers"]) {
    for (const point of ready.measurements[group]?.points ?? []) point.body = 40;
  }

  doc.orders = [ready, blocked];
  return {
    id: "trial-nketia",
    client: {
      first_name: "Kwaku",
      last_name: "Acheampong",
      email: TRIAL_EMAIL,
      phone: "",
      height_cm: null,
      weight_kg: null,
      notes: "Local fixture trial for the Mail tab. Not a production record.",
    },
    doc,
  };
}

function fillExampleMeasurements(order: Order) {
  const jacket = order.measurements.jacket;
  if (!jacket) return;
  const sample: Record<string, [number, number]> = {
    "Front Length": [76, 78],
    "Back Length": [76, 78],
    "Full Shoulder": [46, 47],
    "Sleeve Length": [64, 64],
    Chest: [98, 104],
    "Stomach (Thinnest)": [86, 92],
    "Belly (Fullest)": [90, 96],
    "Hips (Fullest)": [100, 104],
    "Biceps (Relaxed)": [32, 34],
    Wrist: [17, 18],
    Neck: [39, 40],
  };
  for (const point of jacket.points) {
    const pair = sample[point.part];
    if (!pair) continue;
    point.body = pair[0];
    point.finished = pair[1];
  }
}
