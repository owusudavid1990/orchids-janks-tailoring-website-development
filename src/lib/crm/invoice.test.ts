import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { buildInvoicePdf } from "./invoice-document.ts";
import {
  JANKS_INVOICE_BUSINESS,
  JANKS_INVOICE_PAYMENT,
  invoiceBalance,
  invoiceLineAmount,
  invoiceSource,
  invoiceTotal,
  parseInvoiceForm,
  resolveInvoiceForm,
} from "./invoice.ts";
import { createOrder, duplicateOrder, type InvoiceForm } from "./logic.ts";

const root = path.join(import.meta.dirname, "../../..");

function suit() {
  const order = createOrder({
    type: "suit",
    unit: "cm",
    fields: [],
    measurementGroups: { jacket: ["Chest"] },
    now: new Date("2026-12-06T12:00:00Z"),
  });
  order.orderNo = "EX-S-1001";
  order.invoiceNo = "INV-2026-0001";
  order.payment = { currency: "GBP", price: 2450, deposit: 800, paidStatus: "deposit" };
  return order;
}

const party = {
  name: "James Hart",
  phone: "07700 900123",
  email: "example.james.hart@example.com",
};

describe("order invoice", () => {
  it("fills the client, the order, the date, the stored JANKS details, and the payment details, and leaves prices and VAT blank", () => {
    const source = invoiceSource(suit(), party, new Date("2026-12-19T12:00:00Z"));
    assert.equal(source.invoiceNumber, "INV-2026-0001");
    assert.equal(source.orderReference, "EX-S-1001");
    assert.equal(source.date, "2026-12-19");
    assert.equal(source.customerName, "James Hart");
    assert.equal(source.phone, "07700 900123");
    assert.equal(source.email, "example.james.hart@example.com");
    assert.equal(source.businessName, JANKS_INVOICE_BUSINESS.businessName);
    assert.equal(source.companyNumber, "16870658");
    assert.match(source.registeredOffice, /Paul Street/);
    assert.equal(source.vatNumber, "");
    assert.equal(source.bankName, "");
    assert.equal(source.accountName, JANKS_INVOICE_PAYMENT.accountName);
    assert.equal(source.accountName, "JANKS TAILORING LTD");
    assert.equal(source.sortCode, "04-06-05");
    assert.equal(source.accountNumber, "29455950");
    assert.match(source.bankAddress, /Featherstone Building/);
    assert.equal(source.lineItems.length, 1);
    assert.equal(source.lineItems[0].description, "");
    assert.equal(source.lineItems[0].unitPrice, null);
    assert.equal(source.amountPaid, null);
    assert.equal(invoiceTotal(source.lineItems), 0);
    assert.equal(source.lineItems[0].id, "line-1");
    assert.deepEqual(invoiceSource(suit(), party, new Date("2026-12-19T12:00:00Z")), source);
  });

  it("leaves a missing phone blank and does not copy the order price onto a line", () => {
    const order = suit();
    const source = invoiceSource(order, { ...party, phone: "  " }, new Date("2026-12-19T12:00:00Z"));
    assert.equal(source.phone, "");
    assert.equal(source.amountPaid, null);
    assert.equal(source.lineItems[0].unitPrice, null);
  });

  it("adds line amounts in pounds and subtracts the amount paid", () => {
    const items = [
      { id: "a", description: "EXAMPLE navy suit", quantity: 1, unitPrice: 100 },
      { id: "b", description: "EXAMPLE shirt", quantity: 2, unitPrice: 40.5 },
    ];
    assert.equal(invoiceLineAmount(items[1]), 81);
    assert.equal(invoiceTotal(items), 181);
    assert.equal(invoiceBalance(181, 50), 131);
    assert.equal(invoiceBalance(181, 200), 0);
    assert.equal(invoiceBalance(181, null), 181);
  });

  it("keeps a saved invoice number and fills a blank one from the reserved number", () => {
    const order = suit();
    const saved = invoiceSource(order, party, new Date("2026-12-19T12:00:00Z"));
    order.invoice = { ...saved, invoiceNumber: "INV-2026-0044", orderReference: "EX-S-1001" };
    const resolved = resolveInvoiceForm(order, party, new Date("2026-12-19T12:00:00Z"));
    assert.equal(resolved.invoiceNumber, "INV-2026-0044");
    assert.equal(resolved.orderReference, "EX-S-1001");
    order.invoice = { ...saved, invoiceNumber: "", orderReference: "" };
    const filled = resolveInvoiceForm(order, party, new Date("2026-12-19T12:00:00Z"));
    assert.equal(filled.invoiceNumber, "INV-2026-0001");
    assert.equal(filled.orderReference, "EX-S-1001");
    const unsaved = suit();
    unsaved.invoiceNo = undefined;
    assert.equal(invoiceSource(unsaved, party).invoiceNumber, "");
    assert.equal(invoiceSource(unsaved, party).orderReference, "EX-S-1001");
  });

  it("keeps a saved edit on the order and does not change the order number", () => {
    const order = suit();
    const edited: InvoiceForm = {
      ...invoiceSource(order, party, new Date("2026-12-19T12:00:00Z")),
      customerName: "Edited Client",
      email: "edited@example.com",
      lineItems: [{ id: "line-1", description: "EXAMPLE fitting", quantity: 1, unitPrice: 25 }],
      amountPaid: 10,
      notes: "EXAMPLE note",
    };
    order.invoice = edited;
    const resolved = resolveInvoiceForm(order, party, new Date("2026-12-19T12:00:00Z"));
    assert.equal(resolved.customerName, "Edited Client");
    assert.equal(resolved.email, "edited@example.com");
    assert.equal(order.orderNo, "EX-S-1001");
    assert.equal(parseInvoiceForm({ ...edited, notes: "x".repeat(2001) }), null);
    const copy = duplicateOrder(order, new Date("2026-12-19T12:00:00Z"));
    assert.equal(copy.invoice, undefined);
    assert.equal(copy.agreement, undefined);
  });

  it("serves the invoice only after the admin check, and saving does not rewrite the client", () => {
    const source = fs.readFileSync(
      path.join(root, "src/app/api/admin/crm/clients/[id]/orders/[orderId]/invoice/route.ts"),
      "utf8",
    );
    const getAt = source.indexOf("export async function GET");
    const putAt = source.indexOf("export async function PUT");
    assert.ok(source.indexOf("requireAdmin", getAt) > getAt);
    assert.ok(source.indexOf("requireAdmin", putAt) > putAt);
    assert.ok(source.indexOf("saveOrderInvoice", putAt) > source.indexOf("requireAdmin", putAt));
    assert.equal(source.includes("ensureOrderInvoiceNumber"), true);
    assert.equal(source.includes("allocateInvoiceNumber"), true);
    const ordersRoute = fs.readFileSync(path.join(root, "src/app/api/admin/crm/clients/[id]/orders/route.ts"), "utf8");
    assert.equal(ordersRoute.includes("allocateOrderReference"), true);
    const clientRoute = fs.readFileSync(path.join(root, "src/app/api/admin/crm/clients/[id]/route.ts"), "utf8");
    assert.equal(clientRoute.includes("ensureClientOrderReferences"), true);
    const repo = fs.readFileSync(path.join(root, "src/lib/crm/repository.ts"), "utf8");
    const saveAt = repo.indexOf("export async function saveOrderInvoice");
    const nextFn = repo.indexOf("export async function", saveAt + 10);
    const saveFn = repo.slice(saveAt, nextFn);
    assert.equal(saveFn.includes("order.invoice"), true);
    assert.equal(saveFn.includes("updateClient"), false);
    assert.equal(saveFn.includes("first_name"), false);
    assert.equal(saveFn.includes("order.orderNo ="), false);
    assert.equal(saveFn.includes("order.payment"), false);
    const page = fs.readFileSync(
      path.join(root, "src/app/admin/clients/[id]/orders/[orderId]/invoice/page.tsx"),
      "utf8",
    );
    const editor = fs.readFileSync(path.join(root, "src/components/admin/crm/InvoiceEditor.tsx"), "utf8");
    assert.equal(page.includes("InvoiceEditor"), true);
    assert.equal(editor.includes("Save invoice"), true);
    assert.equal(editor.includes("Print"), true);
    assert.equal(editor.includes("Save as PDF"), true);
    assert.equal(editor.includes("JANKS_INVOICE_LOGO"), true);
    assert.equal(fs.existsSync(path.join(root, "public/email/janks-signature-logo.png")), true);
    const orderEditor = fs.readFileSync(path.join(root, "src/components/admin/crm/OrderEditor.tsx"), "utf8");
    assert.equal(orderEditor.includes("/invoice"), true);
    assert.equal(orderEditor.includes('label: "Invoice"'), true);
    const clientPage = fs.readFileSync(path.join(root, "src/app/admin/clients/[id]/page.tsx"), "utf8");
    assert.equal(clientPage.includes('"Invoice"'), true);
  });

  it("writes the sample invoice into a PDF in pounds sterling", async () => {
    const form: InvoiceForm = {
      ...invoiceSource(suit(), party, new Date("2026-12-19T12:00:00Z")),
      lineItems: [
        { id: "1", description: "EXAMPLE navy two-piece suit", quantity: 1, unitPrice: 100 },
        { id: "2", description: "EXAMPLE cotton shirt", quantity: 2, unitPrice: 40 },
      ],
      amountPaid: 50,
      notes: "EXAMPLE invoice for review. Not a real client.",
      vatNumber: "",
    };
    const pdf = await buildInvoicePdf(form);
    assert.equal(pdf.subarray(0, 4).toString(), "%PDF");
    const text = pdfPageText(pdf);
    assert.match(text, /James Hart/);
    assert.match(text, /example\.james\.hart@example\.com/);
    assert.match(text, /07700 900123/);
    assert.match(text, /INV-2026-0001/);
    assert.match(text, /EX-S-1001/);
    assert.match(text, /2026-12-19/);
    assert.match(text, /EXAMPLE navy two-piece suit/);
    assert.match(text, /£180\.00/);
    assert.match(text, /£50\.00/);
    assert.match(text, /£130\.00/);
    assert.match(text, /Account name JANKS TAILORING LTD/);
    assert.equal(text.includes("JANKS Tailoring Ltd"), false);
    assert.match(text, /29455950/);
    assert.match(text, /04-06-05/);
    assert.match(text, /Featherstone Building/);
    assert.equal(text.includes("VAT"), false);
    const images = pdfImages(pdf);
    assert.match(images, /image/);
  });

  it("still reads an older saved invoice that has no bank address", () => {
    const older = { ...invoiceSource(suit(), party, new Date("2026-12-19T12:00:00Z")) } as Record<string, unknown>;
    delete older.bankAddress;
    older.accountName = "";
    older.accountNumber = "";
    older.sortCode = "";
    const parsed = parseInvoiceForm(older);
    assert.equal(parsed?.bankAddress, "");
    const order = suit();
    order.invoice = parsed!;
    const resolved = resolveInvoiceForm(order, party, new Date("2026-12-19T12:00:00Z"));
    assert.equal(resolved.accountName, "JANKS TAILORING LTD");
    assert.equal(resolved.accountNumber, "29455950");
  });

  it("shows the legal account name for the earlier default, and keeps a name typed differently", () => {
    const order = suit();
    const saved = invoiceSource(order, party, new Date("2026-12-19T12:00:00Z"));
    order.invoice = { ...saved, accountName: "JANKS Tailoring Ltd" };
    assert.equal(resolveInvoiceForm(order, party).accountName, "JANKS TAILORING LTD");
    order.invoice = { ...saved, accountName: "JANKS Tailoring" };
    assert.equal(resolveInvoiceForm(order, party).accountName, "JANKS Tailoring");
    assert.equal(order.invoice.accountName, "JANKS Tailoring");
  });
});

function pdfPageText(bytes: Buffer): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "invoice-"));
  const file = path.join(dir, "invoice.pdf");
  fs.writeFileSync(file, bytes);
  try {
    return execFileSync("pdftotext", ["-layout", file, "-"], { encoding: "utf8" });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function pdfImages(bytes: Buffer): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "invoice-img-"));
  const file = path.join(dir, "invoice.pdf");
  fs.writeFileSync(file, bytes);
  try {
    return execFileSync("pdfimages", ["-list", file], { encoding: "utf8" });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
