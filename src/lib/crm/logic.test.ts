import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildReminders,
  createOrder,
  defaultStyle,
  documentFromProfile,
  missingRequirements,
  orderBalance,
  parsePhotoMeta,
  phoneKey,
  resolvedPaidStatus,
  totalPaidAmount,
  withStatus,
  type Order,
} from "./logic.ts";

describe("payments", () => {
  it("subtracts the deposit and treats a paid order as settled", () => {
    assert.equal(orderBalance({ currency: "GBP", price: 2400, deposit: 800, paidStatus: "deposit" }), 1600);
    assert.equal(orderBalance({ currency: "GBP", price: 2400, deposit: 800, paidStatus: "paid" }), 0);
    assert.equal(orderBalance({ currency: "GBP", price: null, deposit: 100, paidStatus: "unpaid" }), null);
  });

  it("counts a later invoice payment without adding the deposit twice", () => {
    const payment = { currency: "GBP" as const, price: 2450.5, deposit: 800.25, paidStatus: "deposit" as const };
    assert.equal(totalPaidAmount(payment, 2450.5), 2450.5);
    assert.equal(orderBalance(payment, 2450.5), 0);
    assert.equal(orderBalance(payment, 900.5), 1550);
    assert.equal(orderBalance(payment, 100), 1650.25);
    assert.equal(resolvedPaidStatus(payment, 2450.5), "paid");
    assert.equal(resolvedPaidStatus(payment, 900.5), "deposit");
    assert.equal(orderBalance({ currency: "GBP", price: null, deposit: null, paidStatus: "paid" }), 0);
  });
});

describe("orders", () => {
  it("preselects defaults and keeps a multi-select as a list", () => {
    const style = defaultStyle([
      { id: "fit", options: [{ value: "A-Tight", isDefault: false }, { value: "B-Slim(default)", isDefault: true }] },
      { id: "hem", multi: true, options: [{ value: "A-Inner hem(default)", isDefault: true }, { value: "B-Cuff" }] },
    ]);
    assert.equal(style.fit, "B-Slim(default)");
    assert.deepEqual(style.hem, ["A-Inner hem(default)"]);
  });

  it("refuses to leave draft until the starred header fields are filled", () => {
    const order = createOrder({
      type: "suit",
      unit: "cm",
      fields: [],
      measurementGroups: { jacket: ["Chest"] },
      now: new Date("2026-12-06T12:00:00Z"),
    });
    const missing = missingRequirements(order, "James Hart");
    assert.ok(missing.includes("Delivery date"));
    assert.ok(missing.includes("Jacket fabric code"));
    order.deliveryDate = "2027-01-20";
    order.header.jacketFabricCode = "NAVY-220";
    order.header.liningCode = "CUPRO-1";
    order.header.jacketButtons = "HORN-18";
    assert.deepEqual(missingRequirements(order, "James Hart"), []);
  });

  it("appends a timeline event when the status changes", () => {
    const order = createOrder({ type: "shirt", unit: "cm", fields: [], measurementGroups: {}, now: new Date("2026-12-06T12:00:00Z") });
    const next = withStatus(order, "measured", "Showroom", new Date("2026-12-08T12:00:00Z"));
    assert.equal(next.status, "measured");
    assert.equal(next.timeline.at(-1)?.status, "measured");
    assert.equal(withStatus(next, "measured").timeline.length, next.timeline.length);
  });
});

describe("documents and photos", () => {
  it("keeps an older measurement profile beside a new document", () => {
    const { doc, legacy } = documentFromProfile({ jacket: { style: { lapel: "A" } } });
    assert.equal(legacy, true);
    assert.equal(doc.crmVersion, 2);
    assert.deepEqual(doc.orders, []);
    assert.ok(doc.legacyProfile);
  });

  it("reads the photo kind stored with the caption", () => {
    assert.equal(parsePhotoMeta('{"kind":"front","orderId":null,"caption":"At the fitting"}').kind, "front");
    assert.equal(parsePhotoMeta("Wedding reference").kind, "other");
  });
});

describe("reminders", () => {
  it("flags an overdue delivery, a coming fitting and a balance, and hides dismissed ones", () => {
    const order = createOrder({
      type: "suit",
      unit: "cm",
      fields: [],
      measurementGroups: {},
      now: new Date("2026-12-01T12:00:00Z"),
    });
    order.status = "in_production";
    order.deliveryDate = "2026-12-04";
    order.payment = { currency: "GBP", price: 2000, deposit: 500, paidStatus: "deposit" };
    order.timeline.push({ id: "fit-1", status: "fitting_1", at: "2026-12-10", note: "" });
    const reminders = buildReminders({
      today: "2026-12-06",
      bookings: [],
      clients: [{
        id: "c1",
        name: "James Hart",
        email: "example.james.hart@example.com",
        phone: "07700900123",
        doc: {
          crmVersion: 2,
          customerCode: "EX-1001",
          gender: "male",
          unitPreference: "cm",
          address: "",
          isExample: true,
          bodyShape: {},
          measurements: {},
          orders: [order],
          bookingLinks: [],
          reminderAcks: [],
        },
      }],
    });
    assert.ok(reminders.some((r) => r.kind === "overdue"));
    assert.ok(reminders.some((r) => r.kind === "fitting"));
    assert.ok(reminders.some((r) => r.kind === "balance" && r.detail.includes("1,500")));

    const hidden = buildReminders({
      today: "2026-12-06",
      bookings: [{
        id: "b1",
        email: "other@example.com",
        phone: "+44 7700 900123",
        bookingDate: "2026-12-09",
        bookingTime: "11:00",
        service: "Home consultation",
        firstName: "James",
        lastName: "Hart",
        status: "confirmed",
      }],
      clients: [{
        id: "c1",
        name: "James Hart",
        email: null,
        phone: "07700 900123",
        doc: {
          crmVersion: 2,
          customerCode: "",
          gender: "",
          unitPreference: "cm",
          address: "",
          isExample: false,
          bodyShape: {},
          measurements: {},
          orders: [],
          bookingLinks: [],
          reminderAcks: [],
        },
      }],
    });
    assert.ok(hidden.some((r) => r.kind === "booking"));
    assert.equal(phoneKey("+44 (0)7700 900123"), phoneKey("07700900123"));
    void (order as Order);
  });
});
