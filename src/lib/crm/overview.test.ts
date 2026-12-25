import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createOrder, emptyDocument, type InvoiceForm, type Order } from "./logic.ts";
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

function invoice(order: Order, amountPaid: number | null): InvoiceForm {
  return {
    invoiceNumber: order.invoiceNo || "INV-2026-0001",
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
    amountPaid,
    notes: "",
  };
}

function clientFrom(orders: Order[], id = "c1", firstName = "James") {
  const doc = emptyDocument();
  doc.orders = orders;
  return buildOverviewClient({
    id,
    firstName,
    lastName: "Hart",
    email: `${firstName.toLowerCase()}@example.com`,
    phone: "07700900123",
    customerCode: "",
    isExample: false,
    doc,
    bookings: [],
  }, "2026-12-06");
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
    assert.equal(client.orders[0].paymentStatus, "deposit");
    assert.equal(client.hasUpcoming, true);
    assert.equal(client.hasBalance, true);
    assert.equal(client.hasPartial, true);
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
    order.invoice = invoice(order, 900.5);
    assert.equal(paymentsReceived(order), 900.5);

    const paid = suit();
    paid.payment = { currency: "GBP", price: 320.75, deposit: 320.75, paidStatus: "paid" };
    paid.deliveryDate = "2027-03-01";
    paid.timeline = [];
    const paidClient = clientFrom([paid], "c2", "Ada");
    assert.equal(paidClient.fullyPaid, true);
    assert.equal(paidClient.outstanding, 0);
    assert.equal(clientMatchesOverview(paidClient, "ada", "paid"), true);
    assert.equal(clientMatchesOverview(paidClient, "ada", "balance"), false);
    assert.equal(clientMatchesOverview(paidClient, "JANKS-2026-0001", "all"), true);

    const unpaid = suit();
    unpaid.payment = { currency: "GBP", price: null, deposit: null, paidStatus: "unpaid" };
    const unpaidClient = clientFrom([unpaid], "c3", "No");
    assert.equal(unpaidClient.fullyPaid, false);
    assert.equal(clientMatchesOverview(unpaidClient, "", "paid"), false);
  });

  it("clears the balance when a later invoice payment covers the rest", () => {
    const order = suit();
    order.invoice = invoice(order, 2450.5);
    const client = clientFrom([order]);
    assert.equal(client.orders[0].paymentsReceived, 2450.5);
    assert.equal(client.orders[0].balance, 0);
    assert.equal(client.orders[0].paymentStatus, "paid");
    assert.equal(client.payments, 2450.5);
    assert.equal(client.outstanding, 0);
    assert.equal(client.fullyPaid, true);
    assert.equal(client.hasBalance, false);
    assert.equal(client.hasPartial, false);
    assert.equal(clientMatchesOverview(client, "", "paid"), true);
    assert.equal(clientMatchesOverview(client, "", "balance"), false);
    assert.equal(clientMatchesOverview(client, "", "partial"), false);
  });

  it("keeps a partial invoice payment on the deposit list and reduces the balance", () => {
    const order = suit();
    order.invoice = invoice(order, 900.5);
    const client = clientFrom([order]);
    assert.equal(client.orders[0].paymentsReceived, 900.5);
    assert.equal(client.orders[0].balance, 1550);
    assert.equal(client.orders[0].paymentStatus, "deposit");
    assert.equal(client.hasPartial, true);
    assert.equal(client.hasBalance, true);
    assert.equal(client.fullyPaid, false);
    assert.equal(clientMatchesOverview(client, "", "partial"), true);
    assert.equal(clientMatchesOverview(client, "", "paid"), false);
  });

  it("uses the higher of deposit and invoice amount so a blank invoice figure does not wipe the deposit", () => {
    const order = suit();
    order.invoice = invoice(order, 0);
    assert.equal(paymentsReceived(order), 800.25);
    const client = clientFrom([order]);
    assert.equal(client.orders[0].balance, 1650.25);
    assert.equal(client.deposits, 800.25);
    assert.equal(client.payments, 800.25);
  });

  it("leaves cancelled orders out of billed, deposit, paid and balance totals", () => {
    const live = suit();
    live.payment = { currency: "GBP", price: 320.75, deposit: 320.75, paidStatus: "paid" };
    live.timeline = [];
    live.deliveryDate = "2027-03-01";
    const cancelled = suit();
    cancelled.id = "suit-cancelled";
    cancelled.orderNo = "JANKS-2026-0002";
    cancelled.status = "cancelled";
    cancelled.payment = { currency: "GBP", price: 1800.4, deposit: 200.1, paidStatus: "deposit" };
    const client = clientFrom([live, cancelled], "c4", "Settled");
    assert.equal(client.billed, 320.75);
    assert.equal(client.deposits, 320.75);
    assert.equal(client.payments, 320.75);
    assert.equal(client.outstanding, 0);
    assert.equal(client.fullyPaid, true);
    assert.equal(client.hasBalance, false);
    assert.equal(clientMatchesOverview(client, "", "paid"), true);
    assert.equal(client.orders.length, 2);
  });

  it("does not treat a cancelled-only client as paid", () => {
    const cancelled = suit();
    cancelled.status = "cancelled";
    const client = clientFrom([cancelled], "c5", "Gone");
    assert.equal(client.billed, 0);
    assert.equal(client.outstanding, 0);
    assert.equal(client.fullyPaid, false);
    assert.equal(client.hasPartial, false);
    assert.equal(clientMatchesOverview(client, "", "paid"), false);
  });

  it("treats an order marked paid with no price as settled", () => {
    const order = suit();
    order.payment = { currency: "GBP", price: null, deposit: null, paidStatus: "paid" };
    const client = clientFrom([order], "c6", "Marked");
    assert.equal(paymentsReceived(order), 0);
    assert.equal(client.orders[0].balance, 0);
    assert.equal(client.orders[0].paymentStatus, "paid");
    assert.equal(client.fullyPaid, true);
    assert.equal(clientMatchesOverview(client, "", "paid"), true);
  });

  it("adds multi-order totals and keeps a mixed client off the paid list", () => {
    const paid = suit();
    paid.payment = { currency: "GBP", price: 320.75, deposit: 320.75, paidStatus: "paid" };
    const open = suit();
    open.id = "suit-2";
    open.orderNo = "JANKS-2026-0003";
    open.payment = { currency: "GBP", price: 1100.25, deposit: 100.1, paidStatus: "deposit" };
    const client = clientFrom([paid, open], "c7", "Mixed");
    assert.equal(client.billed, 1421);
    assert.equal(client.deposits, 420.85);
    assert.equal(client.payments, 420.85);
    assert.equal(client.outstanding, 1000.15);
    assert.equal(client.fullyPaid, false);
    assert.equal(client.hasPartial, true);
    assert.equal(client.hasBalance, true);
    assert.equal(clientMatchesOverview(client, "", "partial"), true);
    assert.equal(clientMatchesOverview(client, "", "paid"), false);
  });

  it("keeps unpaid clients with no money received off the deposit list", () => {
    const order = suit();
    order.payment = { currency: "GBP", price: 500.5, deposit: null, paidStatus: "unpaid" };
    const client = clientFrom([order], "c8", "Unpaid");
    assert.equal(client.orders[0].paymentStatus, "unpaid");
    assert.equal(client.hasPartial, false);
    assert.equal(client.hasBalance, true);
    assert.equal(clientMatchesOverview(client, "", "partial"), false);
    assert.equal(clientMatchesOverview(client, "", "balance"), true);
  });

  it("recomputes summary totals from the clients in the current view", () => {
    const paid = clientFrom([(() => {
      const order = suit();
      order.payment = { currency: "GBP", price: 320.75, deposit: 320.75, paidStatus: "paid" };
      order.timeline = [];
      return order;
    })()], "paid-1", "Ada");
    const partial = clientFrom([suit()], "partial-1", "James");
    const paidOnly = [paid, partial].filter((client) => clientMatchesOverview(client, "", "paid"));
    const kpis = overviewKpis(paidOnly, "2026-12-06");
    assert.equal(kpis.clients, 1);
    assert.equal(kpis.billed, 320.75);
    assert.equal(kpis.payments, 320.75);
    assert.equal(kpis.outstanding, 0);
  });
});
