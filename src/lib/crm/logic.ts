/**
 * Pure CRM rules: documents, payments, reminders, and the checks that decide
 * when an order can leave draft. No database and no catalogue file, so the
 * same functions run in the admin UI, the API, and the tests.
 */

export const ORDER_TYPES = ["suit", "shirt", "coat"] as const;
export type OrderType = (typeof ORDER_TYPES)[number];

export const ORDER_STATUSES = [
  { id: "draft", label: "Draft" },
  { id: "consultation", label: "Consultation" },
  { id: "measured", label: "Measured" },
  { id: "ordered", label: "Ordered" },
  { id: "in_production", label: "In production" },
  { id: "fitting_1", label: "Fitting 1" },
  { id: "fitting_2", label: "Fitting 2" },
  { id: "ready", label: "Ready" },
  { id: "delivered", label: "Delivered" },
  { id: "cancelled", label: "Cancelled" },
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number]["id"];

export const OPEN_STATUSES: OrderStatus[] = [
  "draft",
  "consultation",
  "measured",
  "ordered",
  "in_production",
  "fitting_1",
  "fitting_2",
  "ready",
];

export type Unit = "cm" | "inch";
export type Gender = "" | "male" | "female" | "other" | "unspecified";
export type PaidStatus = "unpaid" | "deposit" | "paid";
export type PhotoKind = "front" | "side" | "back" | "design" | "other";

export interface Payment {
  currency: "GBP";
  price: number | null;
  deposit: number | null;
  paidStatus: PaidStatus;
}

export interface TimelineEvent {
  id: string;
  status: OrderStatus;
  at: string;
  note: string;
}

export interface MeasurementPoint {
  part: string;
  body: number | null;
  finished: number | null;
}

export interface MeasurementBlock {
  unit: Unit;
  points: MeasurementPoint[];
  specialRequirements: string;
}

export interface Monogram {
  content: string;
  color: string;
  font: string;
  position: string;
}

export interface SignOffRole {
  name: string;
  date: string;
}

export interface PatternAdjustment {
  id: string;
  value: string;
}

export interface Order {
  id: string;
  type: OrderType;
  orderNo: string;
  orderDate: string;
  deliveryDate: string;
  status: OrderStatus;
  header: Record<string, string>;
  style: Record<string, string | string[]>;
  measurements: Record<string, MeasurementBlock>;
  bodyShape: Record<string, string>;
  monogram: Monogram;
  recommendedStyle: {
    galleryStyle?: string;
    frontStyle?: string;
    backStyle?: string;
  };
  specialRequirements: string;
  patternAdjustments: PatternAdjustment[];
  signOff: Record<string, SignOffRole>;
  payment: Payment;
  timeline: TimelineEvent[];
  /**
   * Party lines written into this order's service agreement.
   * Absent means the agreement uses the client and the order.
   * Editing these lines does not change the client profile or `orderNo`.
   */
  agreement?: AgreementForm;
  /**
   * Invoice kept on this order. Absent means the invoice has not been saved yet
   * and the page fills the client, the order, and the stored JANKS details.
   * Editing the invoice does not change the client profile or `orderNo`.
   */
  invoice?: InvoiceForm;
  /**
   * Invoice number reserved when the invoice is first opened.
   * A saved invoice keeps its own `invoiceNumber`. This value is reused on reset.
   */
  invoiceNo?: string;
  isExample: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BookingLink {
  bookingId: string;
  orderId?: string;
}

export interface CrmDocument {
  crmVersion: 2;
  customerCode: string;
  gender: Gender;
  unitPreference: Unit;
  address: string;
  isExample: boolean;
  bodyShape: Record<string, string>;
  measurements: Record<string, MeasurementBlock>;
  orders: Order[];
  bookingLinks: BookingLink[];
  reminderAcks: string[];
  correspondence: ClientLetter[];
  legacyProfile?: unknown;
}

/** A message kept on the client record: an email sent from the admin, or a contact-form message. */
export interface ClientLetter {
  id: string;
  at: string;
  to: string;
  subject: string;
  body: string;
  orderId: string | null;
  direction?: "in" | "out";
  from?: string;
  source?: "admin" | "contact";
}

export interface PhotoMeta {
  kind: PhotoKind;
  orderId: string | null;
  caption: string;
}

export interface StyleOptionLike {
  value: string;
  isDefault?: boolean;
}

export interface StyleFieldLike {
  id: string;
  multi?: boolean;
  options: StyleOptionLike[];
}

const SIGN_OFF_ROLES = [
  "formMaker",
  "reviewTailor",
  "patternDesigner",
  "merchandiser",
  "qualityInspector",
  "warehouseKeeper",
] as const;

export function londonToday(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/London",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function emptyPayment(): Payment {
  return { currency: "GBP", price: null, deposit: null, paidStatus: "unpaid" };
}

export function roundMoney(n: number): number {
  return Math.round(n * 100) / 100;
}

function finiteMoney(value: number | null | undefined): number | null {
  return value == null || Number.isNaN(value) || !Number.isFinite(value) ? null : value;
}

/**
 * Money already taken for an order: the higher of the recorded deposit and
 * any later invoice payment. A later invoice figure includes the deposit, so
 * the two amounts are never added together.
 */
export function totalPaidAmount(payment: Payment, invoiceAmountPaid?: number | null): number {
  const deposit = finiteMoney(payment.deposit) ?? 0;
  const invoice = finiteMoney(invoiceAmountPaid) ?? 0;
  return roundMoney(Math.max(deposit, invoice));
}

/**
 * Balance still owed. A fully paid order is zero. Null when no price has been agreed.
 * Invoice payments count when they are higher than the recorded deposit.
 */
export function orderBalance(payment: Payment, invoiceAmountPaid?: number | null): number | null {
  if (payment.paidStatus === "paid") return 0;
  if (payment.price == null || Number.isNaN(payment.price)) return null;
  return roundMoney(Math.max(0, payment.price - totalPaidAmount(payment, invoiceAmountPaid)));
}

/** Paid, deposit, or unpaid, using invoice payments as well as the order record. */
export function resolvedPaidStatus(payment: Payment, invoiceAmountPaid?: number | null): PaidStatus {
  if (payment.paidStatus === "paid") return "paid";
  const paid = totalPaidAmount(payment, invoiceAmountPaid);
  const balance = orderBalance(payment, invoiceAmountPaid);
  if (payment.price != null && balance === 0 && paid > 0) return "paid";
  if (paid > 0 || payment.paidStatus === "deposit") return "deposit";
  return "unpaid";
}

export function paymentStatusLabel(status: PaidStatus): string {
  if (status === "paid") return "Paid";
  if (status === "deposit") return "Deposit";
  return "Unpaid";
}

export function formatMoney(amount: number | null): string {
  if (amount == null) return "—";
  return new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(amount);
}

export function statusLabel(status: string): string {
  return ORDER_STATUSES.find((s) => s.id === status)?.label ?? status;
}

export function emptyMeasurements(parts: string[], unit: Unit): MeasurementBlock {
  return {
    unit,
    specialRequirements: "",
    points: parts.map((part) => ({ part, body: null, finished: null })),
  };
}

export function emptyMonogram(): Monogram {
  return { content: "", color: "", font: "", position: "" };
}

export function emptySignOff(): Record<string, SignOffRole> {
  return Object.fromEntries(SIGN_OFF_ROLES.map((role) => [role, { name: "", date: "" }]));
}

export function emptyDocument(): CrmDocument {
  return {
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
    correspondence: [],
  };
}

export function isCrmDocument(data: unknown): data is CrmDocument {
  return Boolean(data && typeof data === "object" && (data as { crmVersion?: number }).crmVersion === 2);
}

/** Keep a pre-CRM measurement profile instead of throwing it away. */
export function documentFromProfile(data: unknown): { doc: CrmDocument; legacy: boolean } {
  if (isCrmDocument(data)) {
    const doc = data as CrmDocument;
    return {
      legacy: false,
      doc: {
        ...emptyDocument(),
        ...doc,
        orders: Array.isArray(doc.orders) ? doc.orders : [],
        bookingLinks: Array.isArray(doc.bookingLinks) ? doc.bookingLinks : [],
        reminderAcks: Array.isArray(doc.reminderAcks) ? doc.reminderAcks : [],
        correspondence: clientLetters(doc.correspondence),
        bodyShape: doc.bodyShape ?? {},
        measurements: doc.measurements ?? {},
      },
    };
  }
  const doc = emptyDocument();
  if (data && typeof data === "object" && Object.keys(data as object).length > 0) {
    doc.legacyProfile = data;
  }
  return { doc, legacy: Boolean(doc.legacyProfile) };
}

export function defaultStyle(fields: StyleFieldLike[]): Record<string, string | string[]> {
  const style: Record<string, string | string[]> = {};
  for (const field of fields) {
    const defaults = field.options.filter((o) => o.isDefault).map((o) => o.value);
    if (defaults.length === 0) continue;
    style[field.id] = field.multi ? defaults : defaults[0];
  }
  return style;
}

export function createOrder(input: {
  type: OrderType;
  unit: Unit;
  fields: StyleFieldLike[];
  measurementGroups: Record<string, string[]>;
  bodyShape?: Record<string, string>;
  measurements?: Record<string, MeasurementBlock>;
  isExample?: boolean;
  now?: Date;
}): Order {
  const now = input.now ?? new Date();
  const today = londonToday(now);
  const stamp = now.toISOString();
  const measurements: Record<string, MeasurementBlock> = {};
  for (const [group, parts] of Object.entries(input.measurementGroups)) {
    const existing = input.measurements?.[group];
    measurements[group] = existing
      ? {
          unit: existing.unit || input.unit,
          specialRequirements: existing.specialRequirements ?? "",
          points: parts.map((part) => {
            const found = existing.points.find((p) => p.part === part);
            return { part, body: found?.body ?? null, finished: found?.finished ?? null };
          }),
        }
      : emptyMeasurements(parts, input.unit);
  }

  const header: Record<string, string> = {};
  if (input.type === "suit") {
    header.jacketQty = "1";
    header.pantsQty = "1";
    header.vestQty = "0";
    header.vestFabricCode = "same as jacket";
    header.vestLiningCode = "same as jacket";
    header.vestButtons = "same as jacket";
  } else if (input.type === "shirt") {
    header.quantity = "1";
  } else {
    header.quantity = "1";
  }

  return {
    id: newId(),
    type: input.type,
    orderNo: "",
    orderDate: today,
    deliveryDate: "",
    status: "draft",
    header,
    style: defaultStyle(input.fields),
    measurements,
    bodyShape: { ...(input.bodyShape ?? {}) },
    monogram: { ...emptyMonogram(), font: "NO.1" },
    recommendedStyle: {},
    specialRequirements: "",
    patternAdjustments: [],
    signOff: emptySignOff(),
    payment: emptyPayment(),
    timeline: [{ id: newId(), status: "draft", at: today, note: "Order opened" }],
    isExample: Boolean(input.isExample),
    createdAt: stamp,
    updatedAt: stamp,
  };
}

export function duplicateOrder(order: Order, now = new Date()): Order {
  const today = londonToday(now);
  const copy = structuredClone(order);
  copy.id = newId();
  copy.status = "draft";
  copy.orderNo = "";
  copy.orderDate = today;
  copy.deliveryDate = "";
  copy.signOff = emptySignOff();
  delete copy.agreement;
  delete copy.invoice;
  delete copy.invoiceNo;
  copy.timeline = [{ id: newId(), status: "draft", at: today, note: "Duplicated from a previous order" }];
  copy.payment = {
    currency: "GBP",
    price: order.payment.price,
    deposit: null,
    paidStatus: "unpaid",
  };
  copy.isExample = order.isExample;
  copy.createdAt = now.toISOString();
  copy.updatedAt = copy.createdAt;
  return copy;
}

export function withStatus(order: Order, status: OrderStatus, note = "", now = new Date()): Order {
  if (order.status === status) return order;
  const today = londonToday(now);
  return {
    ...order,
    status,
    updatedAt: now.toISOString(),
    timeline: [...order.timeline, { id: newId(), status, at: today, note }],
  };
}

const REQUIRED: Record<OrderType, { key: string; label: string; header?: boolean }[]> = {
  suit: [
    { key: "name", label: "Customer name" },
    { key: "orderDate", label: "Order date" },
    { key: "deliveryDate", label: "Delivery date" },
    { key: "jacketFabricCode", label: "Jacket fabric code", header: true },
    { key: "liningCode", label: "Lining code", header: true },
    { key: "jacketButtons", label: "Jacket buttons", header: true },
  ],
  coat: [
    { key: "name", label: "Customer name" },
    { key: "orderDate", label: "Order date" },
    { key: "deliveryDate", label: "Delivery date" },
    { key: "jacketFabricCode", label: "Fabric code", header: true },
    { key: "liningCode", label: "Lining code", header: true },
    { key: "jacketButtons", label: "Buttons", header: true },
    { key: "quantity", label: "Quantity", header: true },
  ],
  shirt: [
    { key: "name", label: "Customer name" },
    { key: "orderDate", label: "Order date" },
    { key: "deliveryDate", label: "Delivery date" },
    { key: "fabricCode", label: "Fabric code", header: true },
    { key: "quantity", label: "Quantity", header: true },
  ],
};

export function missingRequirements(order: Order, customerName: string): string[] {
  const missing: string[] = [];
  for (const field of REQUIRED[order.type]) {
    const value = field.key === "name"
      ? customerName
      : field.header
        ? order.header[field.key]
        : (order as unknown as Record<string, string>)[field.key];
    if (!String(value ?? "").trim()) missing.push(field.label);
  }
  return missing;
}

export function normLabel(value: string): string {
  return value
    .toLowerCase()
    .replace(/（\s*default\s*）/gi, "")
    .replace(/\(\s*default\s*\)/gi, "")
    .replace(/\(\s*extra\s*charge\s*\)/gi, "")
    .replace(/nomal/g, "normal")
    .replace(/turndonw/g, "turndown")
    .replace(/staight/g, "straight")
    .replace(/waistbamd/g, "waistband")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function styleList(value: string | string[] | undefined): string[] {
  if (!value) return [];
  return (Array.isArray(value) ? value : [value]).map((v) => v.trim()).filter(Boolean);
}

export function bellyWarning(block: MeasurementBlock | undefined): boolean {
  if (!block) return false;
  const stomach = block.points.find((p) => /stomach/i.test(p.part));
  const belly = block.points.find((p) => /belly/i.test(p.part));
  if (!stomach || !belly) return false;
  const stomachFilled = stomach.body != null || stomach.finished != null;
  const bellyEmpty = belly.body == null && belly.finished == null;
  return stomachFilled && bellyEmpty;
}

export function emailKey(email: string | null | undefined): string {
  return (email ?? "").trim().toLowerCase();
}

export function phoneKey(phone: string | null | undefined): string {
  const digits = (phone ?? "").replace(/\D/g, "");
  return digits.length >= 7 ? digits.slice(-9) : "";
}

export interface BookingMatchInput {
  id: string;
  email: string;
  phone: string | null;
  bookingDate: string;
  bookingTime: string;
  service: string;
  firstName: string;
  lastName: string | null;
  status: string;
  reference?: string;
  createdAt?: string;
  details?: Record<string, string>;
}

export function bookingsForClient(
  client: { email: string | null; phone: string | null; links: BookingLink[] },
  bookings: BookingMatchInput[]
): { booking: BookingMatchInput; linked: boolean }[] {
  const linkedIds = new Set(client.links.map((l) => l.bookingId));
  const email = emailKey(client.email);
  const phone = phoneKey(client.phone);
  return bookings
    .filter((b) => linkedIds.has(b.id) || (email && emailKey(b.email) === email) || (phone && phoneKey(b.phone) === phone))
    .map((booking) => ({ booking, linked: linkedIds.has(booking.id) }))
    .sort((a, b) => a.booking.bookingDate.localeCompare(b.booking.bookingDate) || a.booking.bookingTime.localeCompare(b.booking.bookingTime));
}

export interface Reminder {
  key: string;
  clientId: string;
  clientName: string;
  orderId?: string;
  bookingId?: string;
  kind: "delivery" | "overdue" | "fitting" | "balance" | "booking";
  title: string;
  detail: string;
  due: string;
  severity: "soon" | "overdue" | "info";
}

export function buildReminders(input: {
  clients: {
    id: string;
    name: string;
    email: string | null;
    phone: string | null;
    doc: CrmDocument;
  }[];
  bookings: BookingMatchInput[];
  today: string;
  horizonDays?: number;
}): Reminder[] {
  const horizon = input.horizonDays ?? 14;
  const until = addDays(input.today, horizon);
  const reminders: Reminder[] = [];

  const push = (reminder: Reminder, acks: string[]) => {
    if (acks.includes(reminder.key)) return;
    reminders.push(reminder);
  };

  for (const client of input.clients) {
    const acks = client.doc.reminderAcks ?? [];
    for (const order of client.doc.orders) {
      if (order.status === "cancelled") continue;
      if (order.deliveryDate && order.status !== "delivered") {
        const overdue = order.deliveryDate < input.today;
        const soon = order.deliveryDate >= input.today && order.deliveryDate <= until;
        if (overdue || soon) {
          push({
            key: `delivery:${order.id}:${order.deliveryDate}`,
            clientId: client.id,
            clientName: client.name,
            orderId: order.id,
            kind: overdue ? "overdue" : "delivery",
            title: overdue ? "Delivery overdue" : "Delivery coming up",
            detail: `${orderLabel(order)} · ${order.deliveryDate}`,
            due: order.deliveryDate,
            severity: overdue ? "overdue" : "soon",
          }, acks);
        }
      }

      for (const event of order.timeline) {
        if (event.status !== "fitting_1" && event.status !== "fitting_2") continue;
        if (!event.at) continue;
        const overdue = event.at < input.today && event.at >= addDays(input.today, -3);
        const soon = event.at >= input.today && event.at <= until;
        if (!overdue && !soon) continue;
        push({
          key: `fitting:${order.id}:${event.id}`,
          clientId: client.id,
          clientName: client.name,
          orderId: order.id,
          kind: "fitting",
          title: statusLabel(event.status),
          detail: `${orderLabel(order)} · ${event.at}`,
          due: event.at,
          severity: overdue ? "overdue" : "soon",
        }, acks);
      }

      const balance = orderBalance(order.payment, order.invoice?.amountPaid);
      if (balance != null && balance > 0 && order.status !== "draft") {
        push({
          key: `balance:${order.id}:${balance}`,
          clientId: client.id,
          clientName: client.name,
          orderId: order.id,
          kind: "balance",
          title: "Balance due",
          detail: `${orderLabel(order)} · ${formatMoney(balance)}`,
          due: order.deliveryDate || input.today,
          severity: "info",
        }, acks);
      }
    }

    for (const match of bookingsForClient(
      { email: client.email, phone: client.phone, links: client.doc.bookingLinks },
      input.bookings
    )) {
      const b = match.booking;
      if (b.status === "cancelled") continue;
      if (b.bookingDate < input.today || b.bookingDate > until) continue;
      push({
        key: `booking:${b.id}`,
        clientId: client.id,
        clientName: client.name,
        bookingId: b.id,
        kind: "booking",
        title: "Fitting booked",
        detail: `${b.service} · ${b.bookingDate} ${b.bookingTime}`,
        due: b.bookingDate,
        severity: "soon",
      }, acks);
    }
  }

  const rank = { overdue: 0, soon: 1, info: 2 };
  return reminders.sort((a, b) => rank[a.severity] - rank[b.severity] || a.due.localeCompare(b.due) || a.clientName.localeCompare(b.clientName));
}

export function orderLabel(order: { type: OrderType; orderNo: string }): string {
  const noun = order.type === "suit" ? "Suit" : order.type === "shirt" ? "Shirt" : "Coat";
  return order.orderNo ? `${noun} ${order.orderNo}` : noun;
}

export function encodePhotoMeta(meta: PhotoMeta): string {
  return JSON.stringify({ kind: meta.kind, orderId: meta.orderId, caption: meta.caption });
}

export function parsePhotoMeta(caption: string | null | undefined): PhotoMeta {
  if (!caption) return { kind: "other", orderId: null, caption: "" };
  if (caption.startsWith("{")) {
    try {
      const parsed = JSON.parse(caption) as Partial<PhotoMeta>;
      const kind = parsed.kind;
      const safeKind: PhotoKind = kind === "front" || kind === "side" || kind === "back" || kind === "design" ? kind : "other";
      return {
        kind: safeKind,
        orderId: typeof parsed.orderId === "string" ? parsed.orderId : null,
        caption: typeof parsed.caption === "string" ? parsed.caption : "",
      };
    } catch {
      /* plain caption from the previous clients page */
    }
  }
  return { kind: "other", orderId: null, caption };
}

export function clientInitials(first: string, last?: string | null): string {
  const a = first.trim().charAt(0);
  const b = (last ?? "").trim().charAt(0);
  return (a + b).toUpperCase() || "•";
}

/**
 * When the admin may operate the final service agreement for one order.
 *
 * The approved PDF and Word file can be viewed and downloaded at any point
 * in the order: draft, any status before Ordered, Ordered and later, and
 * cancelled. Missing measurements do not close the file. This check does
 * not rewrite the approved template. The agreement route fills a copy.
 *
 * `missing` still lists body measurements that have no number. A suit with
 * no vest does not need vest figures. Those lines are information only.
 */

export const AGREEMENT_FILES = {
  pdf: {
    filename: "JANKS_Service_Agreement_logo.pdf",
    contentType: "application/pdf",
  },
  docx: {
    filename: "JANKS_Service_Agreement_logo.docx",
    contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  },
} as const;

export type AgreementFileKind = keyof typeof AGREEMENT_FILES;

/** Ordered is the workroom handoff. Later statuses keep the agreement available. */
const AGREEMENT_PRODUCTION_STATUSES: OrderStatus[] = [
  "ordered",
  "in_production",
  "fitting_1",
  "fitting_2",
  "ready",
  "delivered",
];

const AGREEMENT_GROUP_LABEL: Record<string, string> = {
  jacket: "Jacket",
  trousers: "Trousers",
  vest: "Vest",
  shirt: "Shirt",
  coat: "Coat",
};

export interface MissingMeasurement {
  group: string;
  part: string;
}

export interface AgreementReadiness {
  ready: boolean;
  measurementsFilled: boolean;
  productionAboutToBegin: boolean;
  missing: MissingMeasurement[];
  reason: string;
}

export interface AgreementParty {
  name: string;
  phone: string | null;
  email: string | null;
  address: string;
}

export interface AgreementDetail {
  label: string;
  value: string;
}

export function agreementFileUrl(clientId: string, orderId: string, file: AgreementFileKind, download = false, revision?: string): string {
  const params = new URLSearchParams({ file });
  if (download) params.set("download", "1");
  if (revision) params.set("v", revision);
  return `/api/admin/crm/clients/${encodeURIComponent(clientId)}/orders/${encodeURIComponent(orderId)}/agreement?${params}`;
}

/**
 * The six blank lines in section 01 of the approved agreement.
 * Values are stored on the order and can differ from the client profile.
 */
export interface AgreementForm {
  reference: string;
  date: string;
  customerName: string;
  phone: string;
  email: string;
  consultationDate: string;
}

/** One billed line on an order invoice. Amounts are pounds sterling. */
export interface InvoiceLineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number | null;
}

/**
 * Invoice stored on one order. Party lines can differ from the client profile.
 * Payment details start from the JANKS account. The VAT number starts blank.
 */
export interface InvoiceForm {
  invoiceNumber: string;
  date: string;
  customerName: string;
  phone: string;
  email: string;
  orderReference: string;
  businessName: string;
  companyNumber: string;
  registeredOffice: string;
  businessEmail: string;
  businessPhone: string;
  vatNumber: string;
  bankName: string;
  accountName: string;
  sortCode: string;
  accountNumber: string;
  bankAddress: string;
  lineItems: InvoiceLineItem[];
  amountPaid: number | null;
  notes: string;
}

export const AGREEMENT_FORM_FIELDS: { key: keyof AgreementForm; label: string }[] = [
  { key: "reference", label: "Agreement reference" },
  { key: "date", label: "Date" },
  { key: "customerName", label: "Customer name" },
  { key: "phone", label: "Customer phone" },
  { key: "email", label: "Customer email" },
  { key: "consultationDate", label: "Consultation date" },
];

const AGREEMENT_FIELD_LIMIT = 160;

function agreementText(value: string | null | undefined): string {
  return (value ?? "").replace(/\s+/g, " ").trim();
}

/** Earliest consultation recorded on the order, or blank. */
export function agreementConsultationDate(order: Order): string {
  const dates = order.timeline
    .filter((event) => event.status === "consultation" && event.at.trim())
    .map((event) => event.at.trim());
  dates.sort();
  return dates[0] ?? "";
}

/**
 * Party lines taken from the client and the order, before any saved edit.
 * Date is the order date, or today in UK time when the order has no date.
 */
export function agreementSource(order: Order, party: AgreementParty, now = new Date()): AgreementForm {
  const orderDate = agreementText(order.orderDate);
  return {
    reference: agreementText(order.orderNo),
    date: orderDate || londonToday(now),
    customerName: agreementText(party.name),
    phone: agreementText(party.phone),
    email: agreementText(party.email),
    consultationDate: agreementConsultationDate(order),
  };
}

/** A saved edit, or null when the agreement should follow the client and the order. */
export function parseAgreementForm(value: unknown): AgreementForm | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const form = {} as AgreementForm;
  for (const field of AGREEMENT_FORM_FIELDS) {
    const item = raw[field.key];
    if (typeof item !== "string") return null;
    const text = agreementText(item);
    if (text.length > AGREEMENT_FIELD_LIMIT) return null;
    form[field.key] = text;
  }
  return form;
}

/** Saved party lines when this order has them, otherwise the client and the order. */
export function resolveAgreementForm(order: Order, party: AgreementParty, now = new Date()): AgreementForm {
  return parseAgreementForm(order.agreement) ?? agreementSource(order, party, now);
}

export function measurementGroupsForAgreement(order: Order): string[] {
  if (order.type === "shirt") return ["shirt"];
  if (order.type === "coat") return ["coat"];
  const qty = Number(order.header.vestQty);
  const groups = ["jacket", "trousers"];
  if (Number.isFinite(qty) && qty > 0) groups.push("vest");
  return groups;
}

export function missingMeasurements(order: Order): MissingMeasurement[] {
  const missing: MissingMeasurement[] = [];
  for (const group of measurementGroupsForAgreement(order)) {
    const label = AGREEMENT_GROUP_LABEL[group] ?? group;
    const block = order.measurements[group];
    if (!block || block.points.length === 0) {
      missing.push({ group: label, part: "No measurements entered" });
      continue;
    }
    for (const point of block.points) {
      if (point.body == null || Number.isNaN(point.body)) missing.push({ group: label, part: point.part });
    }
  }
  return missing;
}

export function agreementReadiness(order: Order): AgreementReadiness {
  const missing = missingMeasurements(order);
  const measurementsFilled = missing.length === 0;
  const productionAboutToBegin = AGREEMENT_PRODUCTION_STATUSES.includes(order.status);
  const ready = true;
  const reason = "The service agreement can be viewed and downloaded at any point in this order.";
  return { ready, measurementsFilled, productionAboutToBegin, missing, reason };
}

function recordedValue(value: string | null | undefined): string {
  const text = (value ?? "").trim();
  return text || "Not recorded";
}

function agreementGarmentLine(order: Order): string {
  if (order.type === "suit") {
    const vest = Number(order.header.vestQty);
    const vestText = Number.isFinite(vest) && vest > 0 ? `vest ${order.header.vestQty}` : "no vest";
    return `Suit — jacket ${order.header.jacketQty || "1"}, trousers ${order.header.pantsQty || "1"}, ${vestText}`;
  }
  if (order.type === "shirt") return `Shirt — quantity ${order.header.quantity || "1"}`;
  return `Coat — quantity ${order.header.quantity || "1"}`;
}

function agreementClothLine(order: Order): string {
  const pairs: [string, string | undefined][] = order.type === "shirt"
    ? [
        ["Fabric", order.header.fabricCode],
        ["Buttons", order.header.buttonCode],
        ["Contrast fabric", order.header.contrastFabricCode],
      ]
    : order.type === "coat"
      ? [
          ["Fabric", order.header.jacketFabricCode],
          ["Lining", order.header.liningCode],
          ["Buttons", order.header.jacketButtons],
          ["Satin", order.header.tuxedoSatinColor],
        ]
      : [
          ["Jacket fabric", order.header.jacketFabricCode],
          ["Trousers fabric", order.header.pantsFabric],
          ["Lining", order.header.liningCode],
          ["Jacket buttons", order.header.jacketButtons],
          ["Trousers buttons", order.header.pantsButtons],
        ];
  const filled = pairs.filter((pair): pair is [string, string] => Boolean(pair[1]?.trim()));
  if (filled.length === 0) return "Not recorded";
  return filled.map(([label, value]) => `${label}: ${value.trim()}`).join(" · ");
}

function agreementSplitPrice(price: number | null): { deposit: string; balance: string } {
  if (price == null || Number.isNaN(price)) return { deposit: "Not recorded", balance: "Not recorded" };
  const deposit = roundMoney(price * 0.7);
  return { deposit: formatMoney(deposit), balance: formatMoney(roundMoney(price - deposit)) };
}

export function agreementDetails(order: Order, party: AgreementParty): AgreementDetail[] {
  const consultation = order.timeline
    .filter((event) => event.status === "consultation" && event.at)
    .map((event) => event.at)
    .sort()[0];
  const split = agreementSplitPrice(order.payment.price);
  const lines: AgreementDetail[] = [
    { label: "Agreement reference", value: recordedValue(order.orderNo) },
    { label: "Date", value: recordedValue(order.orderDate) },
    { label: "Customer name", value: recordedValue(party.name) },
    { label: "Customer phone", value: recordedValue(party.phone) },
    { label: "Customer email", value: recordedValue(party.email) },
    { label: "Consultation date", value: recordedValue(consultation) },
    { label: "Service", value: "Not recorded on this order" },
    { label: "Garment", value: agreementGarmentLine(order) },
    { label: "Occasion", value: "Not recorded on this order" },
    { label: "Required-by date", value: recordedValue(order.deliveryDate) },
    { label: "Cloth", value: "Not recorded whether this is JANKS cloth or the customer’s own" },
    { label: "Cloth, lining and trims", value: agreementClothLine(order) },
    { label: "Style details", value: "Recorded on this order’s style tabs" },
    { label: "Agreed price", value: order.payment.price == null ? "Not recorded" : formatMoney(order.payment.price) },
    { label: "Deposit, 70%", value: split.deposit },
    { label: "Balance, 30%", value: split.balance },
    { label: "Deposit recorded on the order", value: order.payment.deposit == null ? "Not recorded" : formatMoney(order.payment.deposit) },
    { label: "Custom shirt add-on", value: order.type === "shirt" ? "Yes — this order is a shirt" : "Not recorded on this order" },
    { label: "Customer’s own cloth", value: "Not recorded on this order" },
    { label: "Agreed completion or delivery date", value: recordedValue(order.deliveryDate) },
    { label: "Delivery address", value: recordedValue(party.address) },
  ];
  if (order.specialRequirements.trim()) {
    lines.push({ label: "Special requirements", value: order.specialRequirements.trim() });
  }
  return lines;
}

function clientLetters(value: unknown): ClientLetter[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is ClientLetter => {
    if (!item || typeof item !== "object") return false;
    const letter = item as Partial<ClientLetter>;
    return typeof letter.id === "string" && typeof letter.at === "string" && typeof letter.to === "string" && typeof letter.subject === "string" && typeof letter.body === "string";
  }).map((letter) => ({
    id: letter.id,
    at: letter.at,
    to: letter.to,
    subject: letter.subject,
    body: letter.body,
    orderId: letter.orderId ?? null,
    direction: letter.direction === "in" ? "in" as const : "out" as const,
    from: typeof letter.from === "string" ? letter.from : undefined,
    source: letter.source === "contact" ? "contact" as const : "admin" as const,
  }));
}

/** Keep letters saved on the server when an older copy of the client record is saved. */
export function mergeCorrespondence(incoming: CrmDocument, stored: CrmDocument): CrmDocument {
  const seen = new Set<string>();
  const correspondence: ClientLetter[] = [];
  for (const letter of [...(stored.correspondence ?? []), ...(incoming.correspondence ?? [])]) {
    if (!letter?.id || seen.has(letter.id)) continue;
    seen.add(letter.id);
    correspondence.push(letter);
  }
  return { ...incoming, correspondence };
}

export interface CorrespondenceItem {
  id: string;
  kind: "booking" | "email";
  source: "booking" | "mailbox" | "contact" | "admin";
  direction: "in" | "out" | "other";
  at: string;
  from: string;
  to: string;
  subject: string;
  body: string;
  orderId: string | null;
}

/** One message read from the JANKS mailbox. It is shown only if it involves the open client. */
export interface MailboxNote {
  id: string;
  at: string;
  from: string;
  to: string[];
  cc: string[];
  subject: string;
  body: string;
}

export function extractAddress(value: string): string {
  const match = value.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i);
  return match ? match[0].toLowerCase() : "";
}

const JANKS_MAILBOX = "jankstailoring@gmail.com";

/** The JANKS mailbox is the published address, or whatever address SMTP_USER is. */
export function isJanksMailbox(address: string, mailboxLogin?: string | null): boolean {
  const key = emailKey(extractAddress(address) || address);
  if (!key) return false;
  if (key === emailKey(JANKS_MAILBOX)) return true;
  const login = emailKey(extractAddress(mailboxLogin ?? "") || mailboxLogin);
  return Boolean(login && key === login);
}

const HTML_CONVERT_LIMIT = 200_000;

/** Drop inlined data: URIs before any regular expression touches the HTML. */
export function stripDataUris(html: string): { html: string; hadImage: boolean } {
  const parts: string[] = [];
  let hadImage = false;
  let i = 0;
  const lower = html.toLowerCase();
  while (i < html.length) {
    const at = lower.indexOf("data:", i);
    if (at < 0) {
      parts.push(html.slice(i));
      break;
    }
    parts.push(html.slice(i, at));
    const isImage = lower.startsWith("data:image", at);
    let end = at + 5;
    while (end < html.length) {
      const code = html.charCodeAt(end);
      if (code === 34 || code === 39 || code === 62 || code === 32 || code === 9 || code === 10 || code === 13) break;
      end++;
    }
    if (end - at > 80) {
      if (isImage) hadImage = true;
      i = end;
    } else {
      parts.push(html.slice(at, at + 5));
      i = at + 5;
    }
  }
  return { html: parts.join(""), hadImage };
}

/** Readable text from an HTML-only message. Tags are removed, not shown. */
export function htmlToPlainText(html: string): string {
  try {
    const stripped = stripDataUris(html);
    const capped = stripped.html.length > HTML_CONVERT_LIMIT ? stripped.html.slice(0, HTML_CONVERT_LIMIT) : stripped.html;
    const decoded = capped
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|tr|h[1-6]|li|table)>/gi, "\n")
      .replace(/<li[^>]*>/gi, "\n• ")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;|&#160;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&quot;/gi, "\"")
      .replace(/&#39;|&apos;/gi, "'");
    const text = decoded
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .replace(/[ \t]{2,}/g, " ")
      .trim();
    if (text) return text;
    if (stripped.hadImage) return "This message contains an image.";
    return "";
  } catch {
    return "";
  }
}

/** Plain text for one mailbox message. An image-only note does not throw. */
export function mailboxMessageBody(plain: string, html: string, hasImage = false): string {
  try {
    const text = plain.trim() || htmlToPlainText(html);
    if (text && text !== "This message contains an image.") return text;
    if (text === "This message contains an image." || hasImage) return "This message contains an image.";
    return "";
  } catch {
    return hasImage ? "This message contains an image." : "";
  }
}

/** True only when the open client's address is a sender or recipient. */
export function mailboxMatchesClient(note: Pick<MailboxNote, "from" | "to" | "cc">, clientEmail: string): boolean {
  const want = emailKey(clientEmail);
  if (!want.includes("@")) return false;
  const addresses = [note.from, ...note.to, ...note.cc].map(extractAddress);
  return addresses.some((address) => address === want);
}

function bookingMessage(booking: BookingMatchInput): string {
  const lines = [
    booking.bookingDate ? `${booking.bookingDate}${booking.bookingTime ? ` at ${booking.bookingTime}` : ""}` : "",
    booking.status ? `Status: ${booking.status}` : "",
    ...Object.entries(booking.details ?? {}).filter(([, value]) => String(value ?? "").trim()).map(([key, value]) => `${key}: ${value}`),
  ].filter(Boolean);
  return lines.join("\n") || "No message text was stored with this booking.";
}

function mailKey(subject: string, body: string): string {
  return `${subject.trim().toLowerCase()}|${body.trim().slice(0, 160)}`;
}

/**
 * Booking enquiries, messages saved on the client, and mailbox mail that
 * actually involves this client's address. Mail for anyone else is dropped.
 */
export function correspondenceThread(
  doc: CrmDocument,
  bookings: BookingMatchInput[],
  mailbox: MailboxNote[] = [],
  clientEmail?: string | null,
  mailboxLogin?: string | null,
): CorrespondenceItem[] {
  const matched = clientEmail ? mailbox.filter((note) => mailboxMatchesClient(note, clientEmail)) : [];
  const want = emailKey(clientEmail);
  const mailboxItems: CorrespondenceItem[] = matched.map((note) => {
    const from = extractAddress(note.from) || note.from.trim();
    const to = note.to.map((address) => extractAddress(address) || address.trim()).filter(Boolean).join(", ");
    const fromKey = emailKey(from);
    const direction = fromKey && fromKey === want
      ? "in" as const
      : isJanksMailbox(from, mailboxLogin)
        ? "out" as const
        : "other" as const;
    return {
      id: note.id,
      kind: "email",
      source: "mailbox",
      direction,
      at: note.at,
      from: from || "(unknown sender)",
      to: to || "(no recipient)",
      subject: note.subject.trim() || "(no subject)",
      body: note.body.trim() || "(no message text)",
      orderId: null,
    };
  });
  const seen = new Set(mailboxItems.map((item) => mailKey(item.subject, item.body)));
  const items: CorrespondenceItem[] = bookings.map((booking) => ({
    id: `booking:${booking.id}`,
    kind: "booking",
    source: "booking",
    direction: "in",
    at: booking.createdAt || `${booking.bookingDate || "1970-01-01"}T${booking.bookingTime || "00:00"}`,
    from: booking.email,
    to: "JANKS Tailoring",
    subject: booking.service || "Booking enquiry",
    body: bookingMessage(booking),
    orderId: null,
  }));
  for (const letter of doc.correspondence ?? []) {
    const direction = letter.direction === "in" ? "in" as const : "out" as const;
    const subject = letter.subject;
    const body = letter.body;
    if (seen.has(mailKey(subject, body))) continue;
    items.push({
      id: letter.id,
      kind: "email",
      source: letter.source === "contact" ? "contact" : "admin",
      direction,
      at: letter.at,
      from: letter.from || (direction === "in" ? letter.to : "JANKS Tailoring"),
      to: direction === "in" ? "JANKS Tailoring" : letter.to,
      subject,
      body,
      orderId: letter.orderId,
    });
  }
  return [...items, ...mailboxItems].sort((a, b) => b.at.localeCompare(a.at));
}

/**
 * The address always comes from the open client's record.
 * confirm must be true: the admin has reviewed recipient, subject and body.
 */
export function prepareClientEmail(input: {
  confirm: boolean;
  subject: string;
  body: string;
  clientEmail: string | null | undefined;
}): { ok: true; to: string; subject: string; body: string } | { ok: false; error: string } {
  const to = (input.clientEmail ?? "").trim();
  if (!to.includes("@")) return { ok: false, error: "This client has no email address." };
  if (!input.confirm) return { ok: false, error: "Review the recipient, subject and message before sending." };
  const subject = input.subject.trim();
  const body = input.body.trim();
  if (!subject) return { ok: false, error: "Add a subject." };
  if (!body) return { ok: false, error: "Write the message." };
  if (subject.length > 200) return { ok: false, error: "The subject is too long." };
  if (body.length > 5000) return { ok: false, error: "The message is too long." };
  return { ok: true, to, subject, body };
}
