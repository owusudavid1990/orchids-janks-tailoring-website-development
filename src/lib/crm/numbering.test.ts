import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createOrder, emptyDocument, type CrmDocument } from "./logic.ts";
import {
  collectInvoiceNumbers,
  collectOrderReferences,
  formatSequentialNumber,
  keepOrAssign,
  nextInvoiceNumber,
  nextOrderReference,
  numberTaken,
  parseSequentialNumber,
} from "./numbering.ts";

function orderWith(orderNo: string, invoiceNumber?: string, invoiceNo?: string) {
  const order = createOrder({
    type: "suit",
    unit: "cm",
    fields: [],
    measurementGroups: { jacket: ["Chest"] },
    now: new Date("2026-12-06T12:00:00Z"),
  });
  order.orderNo = orderNo;
  if (invoiceNo) order.invoiceNo = invoiceNo;
  if (invoiceNumber) {
    order.invoice = {
      invoiceNumber,
      date: "2026-12-19",
      customerName: "James Hart",
      phone: "",
      email: "",
      orderReference: orderNo,
      businessName: "JANKS TAILORING LTD",
      companyNumber: "16870658",
      registeredOffice: "",
      businessEmail: "",
      businessPhone: "",
      vatNumber: "",
      bankName: "",
      accountName: "JANKS TAILORING LTD",
      sortCode: "04-06-05",
      accountNumber: "29455950",
      bankAddress: "",
      lineItems: [{ id: "line-1", description: "", quantity: 1, unitPrice: null }],
      amountPaid: null,
      notes: "",
    };
  }
  return order;
}

function docWith(...orders: ReturnType<typeof orderWith>[]): CrmDocument {
  const doc = emptyDocument();
  doc.orders = orders;
  return doc;
}

describe("JANKS numbering", () => {
  it("starts a new London year at 0001 and pads the sequence", () => {
    const now = new Date("2026-12-24T12:00:00Z");
    assert.equal(nextOrderReference([], now), "JANKS-2026-0001");
    assert.equal(nextInvoiceNumber([], now), "INV-2026-0001");
    assert.equal(formatSequentialNumber("JANKS", "2026", 12), "JANKS-2026-0012");
    assert.deepEqual(parseSequentialNumber("JANKS-2026-0007", "JANKS"), { year: "2026", sequence: 7 });
    assert.equal(parseSequentialNumber("EX-S-1001", "JANKS"), null);
  });

  it("continues after the highest matching number and skips values already used", () => {
    const now = new Date("2026-12-24T12:00:00Z");
    const usedOrders = ["EX-S-1001", "JANKS-2026-0002", "JANKS-2025-0099", "JANKS-2026-0004"];
    assert.equal(nextOrderReference(usedOrders, now), "JANKS-2026-0005");
    assert.equal(nextOrderReference(["JANKS-2026-0001", "JANKS-2026-0002"], now), "JANKS-2026-0003");
    const usedInvoices = ["EX-S-1001", "INV-2026-0001", "INV-2026-0003"];
    assert.equal(nextInvoiceNumber(usedInvoices, now), "INV-2026-0004");
  });

  it("does not reuse a number that already exists, even when it is not sequential", () => {
    const now = new Date("2026-12-24T12:00:00Z");
    assert.equal(nextOrderReference(["JANKS-2026-0001"], now), "JANKS-2026-0002");
    const collide = nextOrderReference(["JANKS-2026-0001", "JANKS-2026-0002"], now);
    assert.equal(collide, "JANKS-2026-0003");
    assert.notEqual(collide, "JANKS-2026-0001");
  });

  it("keeps a saved reference or invoice number and generates only when blank", () => {
    assert.equal(keepOrAssign("EX-S-1001", () => "JANKS-2026-0001"), "EX-S-1001");
    assert.equal(keepOrAssign("  INV-2026-0008  ", () => "INV-2026-0009"), "INV-2026-0008");
    assert.equal(keepOrAssign("", () => "JANKS-2026-0001"), "JANKS-2026-0001");
    assert.equal(keepOrAssign("   ", () => "INV-2026-0001"), "INV-2026-0001");
  });

  it("collects saved order references and invoice numbers across clients", () => {
    const docs = [
      docWith(orderWith("JANKS-2026-0001", "INV-2026-0001", "INV-2026-0001")),
      docWith(orderWith("EX-S-1001"), orderWith("TRIAL-READY", "", "INV-2026-0002")),
    ];
    assert.deepEqual(collectOrderReferences(docs).sort(), ["EX-S-1001", "JANKS-2026-0001", "TRIAL-READY"]);
    assert.deepEqual(collectInvoiceNumbers(docs).sort(), ["INV-2026-0001", "INV-2026-0001", "INV-2026-0002"]);
    assert.equal(numberTaken("janks-2026-0001", docs, "order"), true);
    assert.equal(numberTaken("INV-2026-0002", docs, "invoice"), true);
    assert.equal(numberTaken("INV-2026-0002", docs, "invoice", docs[1].orders[1].id), false);
    assert.equal(numberTaken("JANKS-2026-0099", docs, "order"), false);
  });

  it("rolls the sequence when the London year changes", () => {
    assert.equal(nextOrderReference(["JANKS-2026-0042"], new Date("2027-01-01T00:30:00Z")), "JANKS-2027-0001");
    assert.equal(nextInvoiceNumber(["INV-2026-0042"], new Date("2026-12-31T23:30:00Z")), "INV-2026-0043");
  });
});
