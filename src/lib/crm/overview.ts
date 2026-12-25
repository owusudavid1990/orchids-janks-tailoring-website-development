/**
 * All-clients overview: one row per client, with dates, appointments,
 * deposits, payments and balances gathered from the client book.
 */

import {
  OPEN_STATUSES,
  addDays,
  londonToday,
  orderBalance,
  orderLabel,
  resolvedPaidStatus,
  roundMoney,
  totalPaidAmount,
  type BookingMatchInput,
  type CrmDocument,
  type Order,
  type PaidStatus,
} from "./logic.ts";

export type OverviewFilter = "all" | "upcoming" | "balance" | "partial" | "paid";

export interface OverviewOrder {
  id: string;
  type: Order["type"];
  orderNo: string;
  status: Order["status"];
  orderDate: string;
  deliveryDate: string;
  consultationDate: string;
  fittingDates: string[];
  price: number | null;
  deposit: number | null;
  paymentsReceived: number | null;
  balance: number | null;
  paidStatus: PaidStatus;
  paymentStatus: PaidStatus;
  invoiceNo: string;
}

export interface OverviewBooking {
  id: string;
  date: string;
  time: string;
  service: string;
}

export interface OverviewClient {
  id: string;
  firstName: string;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  customerCode: string;
  isExample: boolean;
  orders: OverviewOrder[];
  bookings: OverviewBooking[];
  nextDate: string;
  billed: number;
  deposits: number;
  payments: number;
  outstanding: number;
  hasUpcoming: boolean;
  hasBalance: boolean;
  hasPartial: boolean;
  fullyPaid: boolean;
}

export interface OverviewKpis {
  clients: number;
  activeOrders: number;
  billed: number;
  deposits: number;
  payments: number;
  outstanding: number;
  upcomingDates: number;
}

export interface OverviewSourceClient {
  id: string;
  firstName: string;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  customerCode: string;
  isExample: boolean;
  doc: CrmDocument;
  bookings: BookingMatchInput[];
}

function timelineDate(order: Order, status: Order["status"]): string {
  return order.timeline
    .filter((event) => event.status === status && event.at.trim())
    .map((event) => event.at.trim())
    .sort()[0] ?? "";
}

function fittingDates(order: Order): string[] {
  return order.timeline
    .filter((event) => (event.status === "fitting_1" || event.status === "fitting_2") && event.at.trim())
    .map((event) => event.at.trim())
    .sort();
}

function liveOrders(orders: OverviewOrder[]): OverviewOrder[] {
  return orders.filter((order) => order.status !== "cancelled");
}

function orderSettled(order: OverviewOrder): boolean {
  return order.paymentStatus === "paid" || order.paidStatus === "paid" || (order.price != null && order.balance === 0);
}

/**
 * Money already taken for this order.
 * A paid order counts the full price. Otherwise the higher of the invoice
 * amount paid and the recorded deposit is used, so a later invoice payment
 * is included without adding the deposit twice.
 */
export function paymentsReceived(order: Order): number | null {
  if (order.payment.paidStatus === "paid") {
    if (order.payment.price != null && Number.isFinite(order.payment.price)) return roundMoney(order.payment.price);
    const invoicePaid = order.invoice?.amountPaid;
    const deposit = order.payment.deposit;
    const hasInvoice = invoicePaid != null && Number.isFinite(invoicePaid);
    const hasDeposit = deposit != null && Number.isFinite(deposit);
    if (!hasInvoice && !hasDeposit) return 0;
    return totalPaidAmount(order.payment, invoicePaid);
  }
  const invoicePaid = order.invoice?.amountPaid;
  const deposit = order.payment.deposit;
  const hasInvoice = invoicePaid != null && Number.isFinite(invoicePaid);
  const hasDeposit = deposit != null && Number.isFinite(deposit);
  if (!hasInvoice && !hasDeposit) return null;
  return totalPaidAmount(order.payment, invoicePaid);
}

export function summariseOverviewOrder(order: Order): OverviewOrder {
  const invoicePaid = order.invoice?.amountPaid;
  return {
    id: order.id,
    type: order.type,
    orderNo: order.orderNo,
    status: order.status,
    orderDate: order.orderDate,
    deliveryDate: order.deliveryDate,
    consultationDate: order.agreement?.consultationDate || timelineDate(order, "consultation"),
    fittingDates: fittingDates(order),
    price: order.payment.price,
    deposit: order.payment.deposit,
    paymentsReceived: paymentsReceived(order),
    balance: orderBalance(order.payment, invoicePaid),
    paidStatus: order.payment.paidStatus,
    paymentStatus: resolvedPaidStatus(order.payment, invoicePaid),
    invoiceNo: order.invoice?.invoiceNumber || order.invoiceNo || "",
  };
}

function upcomingDates(client: OverviewClient, today: string, until: string): string[] {
  const dates: string[] = [];
  for (const order of client.orders) {
    if (order.status === "cancelled") continue;
    if (order.consultationDate && order.consultationDate >= today && order.consultationDate <= until) {
      dates.push(order.consultationDate);
    }
    for (const fitting of order.fittingDates) {
      if (fitting >= today && fitting <= until) dates.push(fitting);
    }
    if (order.deliveryDate && order.status !== "delivered" && order.deliveryDate >= today && order.deliveryDate <= until) {
      dates.push(order.deliveryDate);
    }
  }
  for (const booking of client.bookings) {
    if (booking.date >= today && booking.date <= until) dates.push(booking.date);
  }
  return dates;
}

export function buildOverviewClient(source: OverviewSourceClient, today = londonToday()): OverviewClient {
  const orders = source.doc.orders.map(summariseOverviewOrder);
  const bookings = source.bookings
    .filter((booking) => booking.status !== "cancelled")
    .map((booking) => ({
      id: booking.id,
      date: booking.bookingDate,
      time: booking.bookingTime,
      service: booking.service,
    }))
    .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));

  const counted = liveOrders(orders);
  const billed = roundMoney(counted.reduce((sum, order) => sum + (order.price ?? 0), 0));
  const deposits = roundMoney(counted.reduce((sum, order) => sum + (order.deposit ?? 0), 0));
  const payments = roundMoney(counted.reduce((sum, order) => sum + (order.paymentsReceived ?? 0), 0));
  const outstanding = roundMoney(counted.reduce((sum, order) => sum + (order.balance ?? 0), 0));
  const fullyPaid = counted.length > 0 && outstanding === 0 && counted.every(orderSettled);
  const client: OverviewClient = {
    id: source.id,
    firstName: source.firstName,
    lastName: source.lastName,
    email: source.email,
    phone: source.phone,
    customerCode: source.customerCode,
    isExample: source.isExample,
    orders,
    bookings,
    nextDate: "",
    billed,
    deposits,
    payments,
    outstanding,
    hasUpcoming: false,
    hasBalance: outstanding > 0,
    hasPartial: !fullyPaid && counted.some((order) => order.paymentStatus === "deposit" || (order.paymentsReceived ?? 0) > 0),
    fullyPaid,
  };
  const until = addDays(today, 30);
  const dates = upcomingDates(client, today, until).sort();
  client.hasUpcoming = dates.length > 0;
  client.nextDate = dates[0] ?? bookings.find((booking) => booking.date >= today)?.date ?? "";
  return client;
}

export function overviewKpis(clients: OverviewClient[], today = londonToday()): OverviewKpis {
  const until = addDays(today, 30);
  return {
    clients: clients.length,
    activeOrders: clients.reduce((sum, client) => sum + client.orders.filter((order) => OPEN_STATUSES.includes(order.status)).length, 0),
    billed: roundMoney(clients.reduce((sum, client) => sum + client.billed, 0)),
    deposits: roundMoney(clients.reduce((sum, client) => sum + client.deposits, 0)),
    payments: roundMoney(clients.reduce((sum, client) => sum + client.payments, 0)),
    outstanding: roundMoney(clients.reduce((sum, client) => sum + client.outstanding, 0)),
    upcomingDates: clients.reduce((sum, client) => sum + upcomingDates(client, today, until).length, 0),
  };
}

export function clientMatchesOverview(client: OverviewClient, query: string, filter: OverviewFilter): boolean {
  if (filter === "upcoming" && !client.hasUpcoming) return false;
  if (filter === "balance" && !client.hasBalance) return false;
  if (filter === "partial" && !client.hasPartial) return false;
  if (filter === "paid" && !client.fullyPaid) return false;
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  const haystack = [
    client.firstName,
    client.lastName,
    client.email,
    client.phone,
    client.customerCode,
    ...client.orders.flatMap((order) => [order.orderNo, order.invoiceNo, orderLabel(order)]),
    ...client.bookings.map((booking) => booking.service),
  ].join(" ").toLowerCase();
  return haystack.includes(needle);
}

export function formatOverviewDate(value: string): string {
  if (!value) return "—";
  return value;
}
