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
  legacyProfile?: unknown;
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

/** Balance still owed. A fully paid order is zero. Null when no price has been agreed. */
export function orderBalance(payment: Payment): number | null {
  if (payment.paidStatus === "paid") return 0;
  if (payment.price == null || Number.isNaN(payment.price)) return null;
  const deposit = payment.deposit == null || Number.isNaN(payment.deposit) ? 0 : payment.deposit;
  return roundMoney(Math.max(0, payment.price - deposit));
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
  copy.orderNo = order.orderNo ? `${order.orderNo}-copy` : "";
  copy.orderDate = today;
  copy.deliveryDate = "";
  copy.signOff = emptySignOff();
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

      const balance = orderBalance(order.payment);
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
