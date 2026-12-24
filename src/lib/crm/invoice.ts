/**
 * Invoice rules for one client order. Totals are pounds sterling.
 * Business lines reuse details already published on the site.
 * Payment details start from the JANKS account. The VAT number starts blank.
 */

import {
  formatMoney,
  londonToday,
  newId,
  roundMoney,
  type InvoiceForm,
  type InvoiceLineItem,
  type Order,
} from "./logic.ts";

export interface InvoiceParty {
  name: string;
  phone: string | null;
  email: string | null;
}

/**
 * JANKS details already published on jankstailoring.com.
 * The VAT number is omitted on purpose: it is not on the site or in the admin.
 */
export const JANKS_INVOICE_BUSINESS = {
  businessName: "JANKS TAILORING LTD",
  companyNumber: "16870658",
  registeredOffice: "3rd Floor, 86-90 Paul Street, London EC2A 4NE",
  businessEmail: "jankstailoring@gmail.com",
  businessPhone: "+447565533096",
} as const;

/** Payment details supplied for JANKS invoices. Editable on an individual invoice. */
export const JANKS_INVOICE_PAYMENT = {
  accountName: "JANKS TAILORING LTD",
  accountNumber: "29455950",
  sortCode: "04-06-05",
  bankAddress: "4th Floor, The Featherstone Building, 66 City Road, London, EC1Y 2AL",
} as const;

export const JANKS_INVOICE_LOGO = "/email/janks-signature-logo.png";

export const INVOICE_TEXT_FIELDS: { key: keyof Omit<InvoiceForm, "lineItems" | "amountPaid">; label: string }[] = [
  { key: "invoiceNumber", label: "Invoice number" },
  { key: "date", label: "Date" },
  { key: "customerName", label: "Client name" },
  { key: "phone", label: "Client phone" },
  { key: "email", label: "Client email" },
  { key: "orderReference", label: "Order reference" },
  { key: "businessName", label: "Business name" },
  { key: "companyNumber", label: "Company number" },
  { key: "registeredOffice", label: "Registered office" },
  { key: "businessEmail", label: "Business email" },
  { key: "businessPhone", label: "Business phone" },
  { key: "vatNumber", label: "VAT number" },
  { key: "bankName", label: "Bank" },
  { key: "accountName", label: "Account name" },
  { key: "sortCode", label: "Sort code" },
  { key: "accountNumber", label: "Account number" },
  { key: "bankAddress", label: "Bank address" },
  { key: "notes", label: "Notes" },
];

const TEXT_LIMIT = 160;
const NOTES_LIMIT = 2000;
const OFFICE_LIMIT = 240;
const DESCRIPTION_LIMIT = 240;
const MAX_LINES = 40;

function invoiceText(value: string | null | undefined): string {
  return (value ?? "").replace(/\s+/g, " ").trim();
}

function invoiceNotes(value: string | null | undefined): string {
  return (value ?? "").replace(/\r\n/g, "\n").trim();
}

export function emptyInvoiceLine(id = newId()): InvoiceLineItem {
  return { id, description: "", quantity: 1, unitPrice: null };
}

export function invoiceLineAmount(item: InvoiceLineItem): number | null {
  if (item.unitPrice == null || Number.isNaN(item.unitPrice) || Number.isNaN(item.quantity)) return null;
  return roundMoney(item.quantity * item.unitPrice);
}

export function invoiceTotal(items: InvoiceLineItem[]): number {
  return roundMoney(items.reduce((sum, item) => sum + (invoiceLineAmount(item) ?? 0), 0));
}

export function invoiceBalance(total: number, amountPaid: number | null): number {
  const paid = amountPaid == null || Number.isNaN(amountPaid) ? 0 : amountPaid;
  return roundMoney(Math.max(0, total - paid));
}

export function formatInvoiceMoney(amount: number | null): string {
  return formatMoney(amount);
}

/**
 * Fresh invoice for the open order. Client name, email, phone, order reference,
 * reserved invoice number, and today's date are filled in. Line prices and the
 * amount paid are left blank so the admin enters them. Payment details start
 * from the JANKS account. The VAT number stays blank.
 */
export function invoiceSource(order: Order, party: InvoiceParty, now = new Date()): InvoiceForm {
  const orderNo = invoiceText(order.orderNo);
  return {
    invoiceNumber: invoiceText(order.invoiceNo),
    date: londonToday(now),
    customerName: invoiceText(party.name),
    phone: invoiceText(party.phone),
    email: invoiceText(party.email),
    orderReference: orderNo,
    businessName: JANKS_INVOICE_BUSINESS.businessName,
    companyNumber: JANKS_INVOICE_BUSINESS.companyNumber,
    registeredOffice: JANKS_INVOICE_BUSINESS.registeredOffice,
    businessEmail: JANKS_INVOICE_BUSINESS.businessEmail,
    businessPhone: JANKS_INVOICE_BUSINESS.businessPhone,
    vatNumber: "",
    bankName: "",
    accountName: JANKS_INVOICE_PAYMENT.accountName,
    sortCode: JANKS_INVOICE_PAYMENT.sortCode,
    accountNumber: JANKS_INVOICE_PAYMENT.accountNumber,
    bankAddress: JANKS_INVOICE_PAYMENT.bankAddress,
    lineItems: [emptyInvoiceLine("line-1")],
    amountPaid: null,
    notes: "",
  };
}

function parseMoney(value: unknown): number | null | undefined {
  if (value == null || value === "") return null;
  if (typeof value === "number") {
    if (!Number.isFinite(value) || value < 0) return undefined;
    return roundMoney(value);
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const amount = Number(trimmed.replace(/,/g, ""));
    if (!Number.isFinite(amount) || amount < 0) return undefined;
    return roundMoney(amount);
  }
  return undefined;
}

function parseQuantity(value: unknown): number | undefined {
  const amount = typeof value === "string" ? Number(value.trim()) : value;
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount < 0) return undefined;
  return roundMoney(amount);
}

function parseLine(value: unknown): InvoiceLineItem | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  if (typeof raw.description !== "string") return null;
  const description = invoiceText(raw.description);
  if (description.length > DESCRIPTION_LIMIT) return null;
  const quantity = parseQuantity(raw.quantity);
  if (quantity == null) return null;
  const unitPrice = parseMoney(raw.unitPrice);
  if (unitPrice === undefined) return null;
  const id = typeof raw.id === "string" && raw.id.trim() ? raw.id.trim().slice(0, 80) : newId();
  return { id, description, quantity, unitPrice };
}

function textLimit(key: keyof InvoiceForm): number {
  if (key === "notes") return NOTES_LIMIT;
  if (key === "registeredOffice" || key === "bankAddress") return OFFICE_LIMIT;
  return TEXT_LIMIT;
}

/** A saved invoice, or null when the payload is not a complete invoice. */
export function parseInvoiceForm(value: unknown): InvoiceForm | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const form = {} as InvoiceForm;
  for (const field of INVOICE_TEXT_FIELDS) {
    const item = raw[field.key];
    if (field.key === "bankAddress" && item == null) {
      form.bankAddress = "";
      continue;
    }
    if (typeof item !== "string") return null;
    const text = field.key === "notes" ? invoiceNotes(item) : invoiceText(item);
    if (text.length > textLimit(field.key)) return null;
    form[field.key] = text;
  }
  if (!Array.isArray(raw.lineItems) || raw.lineItems.length === 0 || raw.lineItems.length > MAX_LINES) return null;
  const lineItems: InvoiceLineItem[] = [];
  for (const item of raw.lineItems) {
    const line = parseLine(item);
    if (!line) return null;
    lineItems.push(line);
  }
  const amountPaid = parseMoney(raw.amountPaid);
  if (amountPaid === undefined) return null;
  form.lineItems = lineItems;
  form.amountPaid = amountPaid;
  return form;
}

function paymentBlank(form: InvoiceForm): boolean {
  return !form.accountName && !form.accountNumber && !form.sortCode && !form.bankAddress;
}

/** The earlier invoice default. A saved copy of that default is shown as the legal name. */
const PREVIOUS_ACCOUNT_NAME = "JANKS Tailoring Ltd";

function withLegalAccountName(form: InvoiceForm): InvoiceForm {
  if (form.accountName !== PREVIOUS_ACCOUNT_NAME) return form;
  return { ...form, accountName: JANKS_INVOICE_PAYMENT.accountName };
}

function withReservedNumbers(form: InvoiceForm, order: Order): InvoiceForm {
  const invoiceNumber = form.invoiceNumber || invoiceText(order.invoiceNo);
  const orderReference = form.orderReference || invoiceText(order.orderNo);
  if (invoiceNumber === form.invoiceNumber && orderReference === form.orderReference) return form;
  return { ...form, invoiceNumber, orderReference };
}

/** Saved invoice when this order has one, otherwise a fresh invoice from the client and the order. */
export function resolveInvoiceForm(order: Order, party: InvoiceParty, now = new Date()): InvoiceForm {
  const saved = parseInvoiceForm(order.invoice);
  if (!saved) return invoiceSource(order, party, now);
  const named = withLegalAccountName(saved);
  if (!paymentBlank(named)) return withReservedNumbers(named, order);
  return withReservedNumbers({
    ...named,
    accountName: JANKS_INVOICE_PAYMENT.accountName,
    sortCode: JANKS_INVOICE_PAYMENT.sortCode,
    accountNumber: JANKS_INVOICE_PAYMENT.accountNumber,
    bankAddress: JANKS_INVOICE_PAYMENT.bankAddress,
  }, order);
}

export function invoiceFileUrl(clientId: string, orderId: string, download = false, revision?: string): string {
  const params = new URLSearchParams({ file: "pdf" });
  if (download) params.set("download", "1");
  if (revision) params.set("v", revision);
  return `/api/admin/crm/clients/${encodeURIComponent(clientId)}/orders/${encodeURIComponent(orderId)}/invoice?${params}`;
}

export function invoicePdfFilename(form: InvoiceForm): string {
  const ref = (form.invoiceNumber || form.orderReference || "invoice").replace(/[^A-Za-z0-9._-]+/g, "-");
  return `JANKS_Invoice_${ref || "invoice"}.pdf`;
}
