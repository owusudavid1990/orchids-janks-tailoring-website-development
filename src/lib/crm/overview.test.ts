import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createOrder, emptyDocument } from "./logic.ts";
import {
  buildOverviewClient,
  clientMatchesOverview,
  overviewKpis,
  paymentsReceived,
} from "./overview.ts";

function suit(now = new Date("2026-12-06T12:00:00Z")) {
  const order = createOrder({
    type: "suit",
    unit: "cm",
    fields: [],
    measurementGroups: { jacket: ["Chest"] },
    now,
  });
  order.id = "suit-1";
  order.orderNo = "JANKS-2026-0001";
  order.status = "in_production";
  order.deliveryDate = "2026-12-20";
  order.payment = { currency: "GBP", price: 2450.5, deposit: 800.25, paidStatus: "deposit" };
  order.timeline = [
    { id: "c1", status: "consultation", at: "2026-12-08", note: "" },
    { id: "f1", status: "fitting_1", at: "2026-12-18", note: "" },
  ];
  order.invoiceNo = "INV-2026-0001";
  return order;
}

describe("all-clients overview", () => {
  it("gathers dates, deposits, payments and the outstanding balance for every client", () => {
    const doc = emptyDocument();
    doc.customerCode = "EX-1001";
    const order = suit();
    doc.orders = [order];
    const client = buildOverviewClient({
      id: "c1",
      firstName: "James",
      lastName: "Hart",
      email: "james@example.com",
      phone: "07700900123",
      customerCode: doc.customerCode,
      isExample: true,
      doc,
      bookings: [{
        id: "b1",
        email: "james@example.com",
        phone: "07700900123",
        bookingDate: "2026-12-10",
        bookingTime: "14:00",
        service: "Home consultation",
        firstName: "James",
        lastName: "Hart",
        status: "confirmed",
      }],
    }, "2026-12-06");

    assert.equal(client.orders[0].consultationDate, "2026-12-08");
    assert.deepEqual(client.orders[0].fittingDates, ["2026-12-18"]);
    assert.equal(client.orders[0].deliveryDate, "2026-12-20");
    assert.equal(client.orders[0].price, 2450.5);
    assert.equal(client.orders[0].deposit, 800.25);
    assert.equal(client.orders[0].paymentsReceived, 800.25);
    assert.equal(client.orders[0].balance, 1650.25);
    assert.equal(client.orders[0].invoiceNo, "INV-2026-0001");
    assert.equal(client.hasUpcoming, true);
    assert.equal(client.hasBalance, true);
    assert.equal(client.nextDate, "2026-12-08");

    const kpis = overviewKpis([client], "2026-12-06");
    assert.equal(kpis.clients, 1);
    assert.equal(kpis.activeOrders, 1);
    assert.equal(kpis.billed, 2450.5);
    assert.equal(kpis.deposits, 800.25);
    assert.equal(kpis.payments, 800.25);
    assert.equal(kpis.outstanding, 1650.25);
    assert.ok(kpis.upcomingDates >= 3);
  });

  it("uses a saved invoice amount as payments received and filters the book", () => {
    const order = suit();
    order.invoice = {
      invoiceNumber: "INV-2026-0001",
      date: "2026-12-06",
      customerName: "James Hart",
      phone: "",
      email: "",
      orderReference: order.orderNo,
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
      lineItems: [],
      amountPaid: 900.5,
      notes: "",
    };
    assert.equal(paymentsReceived(order), 900.5);

    const paid = suit();
    paid.payment = { currency: "GBP", price: 320.75, deposit: 320.75, paidStatus: "paid" };
    paid.deliveryDate = "2027-03-01";
    paid.timeline = [];
    const paidDoc = emptyDocument();
    paidDoc.orders = [paid];
    const paidClient = buildOverviewClient({
      id: "c2",
      firstName: "Ada",
      lastName: "Cole",
      email: null,
      phone: null,
      customerCode: "",
      isExample: false,
      doc: paidDoc,
      bookings: [],
    }, "2026-12-06");
    assert.equal(paidClient.fullyPaid, true);
    assert.equal(paidClient.outstanding, 0);
    assert.equal(clientMatchesOverview(paidClient, "ada", "paid"), true);
    assert.equal(clientMatchesOverview(paidClient, "ada", "balance"), false);
    assert.equal(clientMatchesOverview(paidClient, "JANKS-2026-0001", "all"), true);

    const unpaid = suit();
    unpaid.payment = { currency: "GBP", price: null, deposit: null, paidStatus: "unpaid" };
    const unpaidDoc = emptyDocument();
    unpaidDoc.orders = [unpaid];
    const unpaidClient = buildOverviewClient({
      id: "c3",
      firstName: "No",
      lastName: "Price",
      email: null,
      phone: null,
      customerCode: "",
      isExample: false,
      doc: unpaidDoc,
      bookings: [],
    }, "2026-12-06");
    assert.equal(unpaidClient.fullyPaid, false);
    assert.equal(clientMatchesOverview(unpaidClient, "", "paid"), false);
  });
});
