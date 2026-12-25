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
  roundMoney,
  type BookingMatchInput,
  type CrmDocument,
  type Order,
  type PaidStatus,
} from "./logic.ts";

export type OverviewFilter = "all" | "upcoming" | "balance" | "paid";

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

/** Money already taken: a saved invoice amount, otherwise the recorded deposit. */
export function paymentsReceived(order: Order): number | null {
  if (order.payment.paidStatus === "paid" && order.payment.price != null) return roundMoney(order.payment.price);
  if (order.invoice?.amountPaid != null && Number.isFinite(order.invoice.amountPaid)) {
    return roundMoney(order.invoice.amountPaid);
  }
  if (order.payment.deposit != null && Number.isFinite(order.payment.deposit)) {
    return roundMoney(order.payment.deposit);
  }
  return null;
}

export function summariseOverviewOrder(order: Order): OverviewOrder {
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
    balance: orderBalance(order.payment),
    paidStatus: order.payment.paidStatus,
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

  const billed = roundMoney(orders.reduce((sum, order) => sum + (order.price ?? 0), 0));
  const deposits = roundMoney(orders.reduce((sum, order) => sum + (order.deposit ?? 0), 0));
  const payments = roundMoney(orders.reduce((sum, order) => sum + (order.paymentsReceived ?? 0), 0));
  const outstanding = roundMoney(orders.reduce((sum, order) => sum + (order.balance ?? 0), 0));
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
    fullyPaid: billed > 0 && outstanding === 0 && orders.every((order) => order.status === "cancelled" || order.paidStatus === "paid" || (order.price != null && order.balance === 0)),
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
