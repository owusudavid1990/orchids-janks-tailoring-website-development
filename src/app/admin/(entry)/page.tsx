"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Navigation } from "@/components/Navigation";
import { AdminTabs } from "@/components/admin/AdminTabs";
import { EmptyState, ExampleMark, inputClass, PaymentChip, StatusChip } from "@/components/admin/crm/pieces";
import { adminFetch } from "@/lib/admin-fetch";
import { formatMoney, londonToday, orderLabel } from "@/lib/crm/logic";
import {
  clientMatchesOverview,
  overviewKpis,
  type OverviewClient,
  type OverviewFilter,
} from "@/lib/crm/overview";
import { Search } from "lucide-react";

const FILTERS: { id: OverviewFilter; label: string }[] = [
  { id: "all", label: "All records" },
  { id: "upcoming", label: "Upcoming dates" },
  { id: "balance", label: "Balance due" },
  { id: "partial", label: "Deposit / Partial" },
  { id: "paid", label: "Paid" },
];

function clientMoney(client: OverviewClient, amount: number): string {
  const live = client.orders.filter((order) => order.status !== "cancelled");
  if (live.length > 0 && live.every((order) => order.price == null) && amount === 0) return "—";
  return formatMoney(amount);
}

export default function AdminOverviewPage() {
  const [clients, setClients] = useState<OverviewClient[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<OverviewFilter>("all");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await adminFetch("/api/admin/crm/overview");
        const json = await res.json().catch(() => ({}));
        if (res.status === 401) setMessage("Please sign in with your JANKS account to view client records.");
        else if (res.status === 403) setMessage("This account doesn't have admin access.");
        else if (res.status === 503) setMessage("Admin access isn't configured yet — ADMIN_EMAILS needs setting in Vercel.");
        else setMessage(json.error || "");
        setClients(json.clients ?? []);
      } catch (err) {
        setMessage(String(err).includes("NOT_SIGNED_IN") ? "Please sign in with your JANKS account to view client records." : "Couldn't load the client records.");
      }
      setLoading(false);
    };
    load();
  }, []);

  const filtered = useMemo(
    () => clients.filter((client) => clientMatchesOverview(client, query, filter)),
    [clients, query, filter],
  );
  const kpis = useMemo(() => overviewKpis(filtered, londonToday()), [filtered]);
  const viewLabel = FILTERS.find((item) => item.id === filter)?.label ?? "All records";

  return (
    <main className="min-h-screen bg-[#070707] text-white">
      <Navigation />
      <section className="mx-auto max-w-7xl px-4 pb-24 pt-28 sm:px-6 lg:px-10">
        <span className="mb-3 block text-[11px] tracking-[0.3em] uppercase text-[#BDA055]">Admin</span>
        <h1 className="font-cinzel text-4xl">All client records</h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-white/60">
          Every client in one place: appointments, fittings, delivery dates, deposits, payments and the balance still due.
        </p>
        <AdminTabs />

        <p className="mb-3 text-sm text-white/50">
          Totals below are for <span className="text-white/80">{viewLabel}</span>
          {query.trim() ? " matching this search" : ""}.
        </p>
        <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4 xl:grid-cols-7">
          <Stat label="Clients" value={loading ? "—" : String(kpis.clients)} />
          <Stat label="Active orders" value={loading ? "—" : String(kpis.activeOrders)} />
          <Stat label="Total to pay" value={loading ? "—" : formatMoney(kpis.billed)} />
          <Stat label="Deposit" value={loading ? "—" : formatMoney(kpis.deposits)} />
          <Stat label="Total paid (incl. deposit)" value={loading ? "—" : formatMoney(kpis.payments)} />
          <Stat label="Balance due" value={loading ? "—" : formatMoney(kpis.outstanding)} />
          <Stat label="Upcoming dates" value={loading ? "—" : String(kpis.upcomingDates)} />
        </div>

        <div className="mb-4 grid gap-3 lg:grid-cols-[1.4fr_repeat(5,minmax(0,0.55fr))]">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
            <input className={`${inputClass} pl-9`} placeholder="Search name, code, phone, order or invoice" value={query} onChange={(event) => setQuery(event.target.value)} />
          </div>
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`border px-3 py-2.5 text-[11px] tracking-[0.14em] uppercase ${filter === item.id ? "border-[#BDA055] bg-[#BDA055]/15 text-[#BDA055]" : "border-white/10 text-white/55"}`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {message ? <p className="mb-6 border border-amber-300/30 bg-amber-300/10 px-4 py-3 text-sm text-amber-100">{message}</p> : null}
        {loading ? <p className="text-sm text-white/40">Loading every client record…</p> : filtered.length === 0 ? (
          <EmptyState
            title={clients.length === 0 ? "No client records yet" : "Nothing matches"}
            body={clients.length === 0 ? "Add a client from the Clients tab. Their dates, deposits and payments will appear here." : filter === "paid" ? "No client has paid every open order in full yet." : "Try another name, order number or filter."}
          />
        ) : (
          <>
            <div className="hidden overflow-x-auto border border-white/10 lg:block">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-white/[0.03] text-[10px] tracking-[0.14em] uppercase text-white/40">
                  <tr>
                    <th className="px-4 py-3 font-normal">Client</th>
                    <th className="px-4 py-3 font-normal">Orders</th>
                    <th className="px-4 py-3 font-normal">Dates and appointments</th>
                    <th className="px-4 py-3 font-normal">Total to pay</th>
                    <th className="px-4 py-3 font-normal">Deposit</th>
                    <th className="px-4 py-3 font-normal">Total paid (incl. deposit)</th>
                    <th className="px-4 py-3 font-normal">Balance due</th>
                    <th className="px-4 py-3 font-normal">Open</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((client) => (
                    <tr key={client.id} className="border-t border-white/10 align-top">
                      <td className="px-4 py-4">
                        <Link href={`/admin/clients/${client.id}`} className="font-cinzel text-lg hover:text-[#BDA055]">
                          {client.firstName} {client.lastName}
                        </Link>
                        {client.isExample ? <span className="ml-2"><ExampleMark /></span> : null}
                        <p className="mt-1 text-xs text-white/45">{[client.customerCode, client.email, client.phone].filter(Boolean).join(" · ") || "No contact yet"}</p>
                      </td>
                      <td className="px-4 py-4">
                        <div className="space-y-3">
                          {client.orders.length === 0 ? <span className="text-white/35">No orders</span> : client.orders.map((order) => (
                            <div key={order.id}>
                              <Link href={`/admin/clients/${client.id}/orders/${order.id}`} className="hover:text-[#BDA055]">{orderLabel(order)}</Link>
                              <div className="mt-1 flex flex-wrap gap-1.5">
                                <StatusChip status={order.status} />
                                <PaymentChip status={order.paymentStatus} />
                              </div>
                            </div>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-4 text-xs leading-relaxed text-white/70">
                        {client.orders.map((order) => (
                          <p key={order.id} className="mb-2">
                            {orderLabel(order)}
                            {order.consultationDate ? ` · Consult ${order.consultationDate}` : ""}
                            {order.fittingDates.length ? ` · Fitting ${order.fittingDates.join(", ")}` : ""}
                            {order.deliveryDate ? ` · Delivery ${order.deliveryDate}` : ""}
                          </p>
                        ))}
                        {client.bookings.map((booking) => (
                          <p key={booking.id} className="text-white/50">{booking.date} {booking.time} · {booking.service}</p>
                        ))}
                        {client.orders.length === 0 && client.bookings.length === 0 ? "—" : null}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">{clientMoney(client, client.billed)}</td>
                      <td className="px-4 py-4 whitespace-nowrap">{clientMoney(client, client.deposits)}</td>
                      <td className="px-4 py-4 whitespace-nowrap">{clientMoney(client, client.payments)}</td>
                      <td className="px-4 py-4 whitespace-nowrap text-[#BDA055]">{clientMoney(client, client.outstanding)}</td>
                      <td className="px-4 py-4">
                        <div className="flex min-w-[8.5rem] flex-col gap-3 text-[10px] tracking-[0.14em] uppercase">
                          <Link href={`/admin/clients/${client.id}`} className="text-[#BDA055] hover:underline">Client</Link>
                          {client.orders.map((order) => (
                            <div key={order.id} className="flex flex-col gap-1">
                              <Link href={`/admin/clients/${client.id}/orders/${order.id}`} className="whitespace-nowrap text-white/60 hover:text-[#BDA055]">
                                {orderLabel(order)}
                              </Link>
                              <Link href={`/admin/clients/${client.id}/orders/${order.id}/invoice`} className="whitespace-nowrap text-white/60 hover:text-[#BDA055]">
                                Invoice{order.invoiceNo ? ` ${order.invoiceNo}` : ""}
                              </Link>
                            </div>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid gap-3 lg:hidden">
              {filtered.map((client) => (
                <article key={client.id} className="border border-white/10 bg-white/[0.03] p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/admin/clients/${client.id}`} className="font-cinzel text-xl hover:text-[#BDA055]">
                      {client.firstName} {client.lastName}
                    </Link>
                    {client.isExample ? <ExampleMark /> : null}
                  </div>
                  <p className="mt-1 text-sm text-white/45">{[client.customerCode, client.email, client.phone].filter(Boolean).join(" · ") || "No contact yet"}</p>
                  <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                    <div><dt className="text-[10px] tracking-[0.14em] uppercase text-white/35">Total to pay</dt><dd>{clientMoney(client, client.billed)}</dd></div>
                    <div><dt className="text-[10px] tracking-[0.14em] uppercase text-white/35">Deposit</dt><dd>{clientMoney(client, client.deposits)}</dd></div>
                    <div><dt className="text-[10px] tracking-[0.14em] uppercase text-white/35">Total paid (incl. deposit)</dt><dd>{clientMoney(client, client.payments)}</dd></div>
                    <div><dt className="text-[10px] tracking-[0.14em] uppercase text-white/35">Balance due</dt><dd className="text-[#BDA055]">{clientMoney(client, client.outstanding)}</dd></div>
                  </dl>
                  <div className="mt-4 space-y-2 text-sm text-white/70">
                    {client.orders.map((order) => (
                      <div key={order.id} className="border border-white/10 p-3">
                        <Link href={`/admin/clients/${client.id}/orders/${order.id}`} className="hover:text-[#BDA055]">{orderLabel(order)}</Link>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          <StatusChip status={order.status} />
                          <PaymentChip status={order.paymentStatus} />
                        </div>
                        <p className="mt-2 text-xs text-white/50">
                          {[
                            order.consultationDate ? `Consult ${order.consultationDate}` : "",
                            order.fittingDates.length ? `Fitting ${order.fittingDates.join(", ")}` : "",
                            order.deliveryDate ? `Delivery ${order.deliveryDate}` : "",
                            order.orderDate ? `Ordered ${order.orderDate}` : "",
                          ].filter(Boolean).join(" · ") || "No dates yet"}
                        </p>
                        <p className="mt-1 text-xs text-white/50">
                          {formatMoney(order.price)} to pay · deposit {formatMoney(order.deposit)} · paid {formatMoney(order.paymentsReceived)} · balance {formatMoney(order.balance)}
                        </p>
                        <Link href={`/admin/clients/${client.id}/orders/${order.id}/invoice`} className="mt-2 inline-block text-[10px] tracking-[0.14em] uppercase text-[#BDA055]">Invoice {order.invoiceNo || ""}</Link>
                      </div>
                    ))}
                    {client.bookings.map((booking) => (
                      <p key={booking.id} className="text-xs text-white/50">{booking.date} {booking.time} · {booking.service}</p>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </section>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-white/10 bg-white/[0.03] px-4 py-4">
      <p className="min-h-[2.4em] text-[10px] leading-snug tracking-[0.16em] uppercase text-white/40">{label}</p>
      <p className="mt-1 font-cinzel text-xl text-[#BDA055] sm:text-2xl">{value}</p>
    </div>
  );
}
