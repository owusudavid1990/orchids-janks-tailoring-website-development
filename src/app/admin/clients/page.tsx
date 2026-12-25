"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Navigation } from "@/components/Navigation";
import { AdminTabs } from "@/components/admin/AdminTabs";
import { Avatar, confirmDelete, DeleteButton, EmptyState, ExampleMark, GhostButton, GoldButton, inputClass, StatusChip } from "@/components/admin/crm/pieces";
import { adminFetch } from "@/lib/admin-fetch";
import { formatMoney, orderBalance, ORDER_STATUSES, type OrderStatus, type PaidStatus } from "@/lib/crm/logic";
import { Search } from "lucide-react";

interface SummaryOrder {
  id: string;
  type: "suit" | "shirt" | "coat";
  orderNo: string;
  status: OrderStatus;
  orderDate: string;
  deliveryDate: string;
  price: number | null;
  deposit: number | null;
  paidStatus: PaidStatus;
  invoiceAmountPaid?: number | null;
}
interface ClientSummary {
  id: string;
  firstName: string;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  customerCode: string;
  isExample: boolean;
  thumbnailUrl: string | null;
  initials: string;
  orders: SummaryOrder[];
  nextBooking: { id: string; date: string; time: string; service: string } | null;
}
interface Reminder {
  key: string;
  clientId: string;
  clientName: string;
  orderId?: string;
  kind: "delivery" | "overdue" | "fitting" | "balance" | "booking";
  title: string;
  detail: string;
  due: string;
  severity: "soon" | "overdue" | "info";
}

export default function AdminClientsPage() {
  const router = useRouter();
  const [clients, setClients] = useState<ClientSummary[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [mailConfigured, setMailConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [draft, setDraft] = useState({ first_name: "", last_name: "", email: "", phone: "", customer_code: "" });

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminFetch("/api/admin/crm/clients");
      const json = await res.json().catch(() => ({}));
      if (res.status === 401) setMessage("Please sign in with your JANKS account to view clients.");
      else if (res.status === 403) setMessage("This account doesn't have admin access.");
      else if (res.status === 503) setMessage("Admin access isn't configured yet — ADMIN_EMAILS needs setting in Vercel.");
      else setMessage(json.error || "");
      setClients(json.clients ?? []);
      setReminders(json.reminders ?? []);
      setMailConfigured(Boolean(json.mailConfigured));
    } catch (err) {
      setMessage(String(err).includes("NOT_SIGNED_IN") ? "Please sign in with your JANKS account to view clients." : "Couldn't load clients.");
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => clients.filter((client) => {
    const haystack = [client.firstName, client.lastName, client.email, client.phone, client.customerCode, ...client.orders.map((order) => order.orderNo)].join(" ").toLowerCase();
    if (query && !haystack.includes(query.trim().toLowerCase())) return false;
    if (type && !client.orders.some((order) => order.type === type)) return false;
    if (status && !client.orders.some((order) => order.status === status)) return false;
    if (from && !client.orders.some((order) => order.deliveryDate >= from)) return false;
    if (to && !client.orders.some((order) => order.deliveryDate && order.deliveryDate <= to)) return false;
    return true;
  }), [clients, query, type, status, from, to]);

  const summary = useMemo(() => {
    const orders = clients.flatMap((client) => client.orders);
    const balance = orders.reduce((sum, order) => order.status === "cancelled" ? sum : sum + (orderBalance({ currency: "GBP", price: order.price, deposit: order.deposit, paidStatus: order.paidStatus }, order.invoiceAmountPaid) ?? 0), 0);
    return {
      production: orders.filter((order) => order.status === "in_production").length,
      fittings: reminders.filter((reminder) => reminder.kind === "fitting" || reminder.kind === "booking").length,
      deliveries: reminders.filter((reminder) => reminder.kind === "delivery" || reminder.kind === "overdue").length,
      balance,
    };
  }, [clients, reminders]);

  const create = async () => {
    const res = await adminFetch("/api/admin/crm/clients", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(draft) });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) { setMessage(json.error || "Couldn't create the client."); return; }
    router.push(`/admin/clients/${json.client.id}`);
  };

  const seed = async () => {
    const res = await adminFetch("/api/admin/crm/seed-example", { method: "POST" });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) { setMessage(json.error || "Couldn't add the example."); return; }
    router.push(`/admin/clients/${json.client.id}`);
  };

  const removeClient = async (client: ClientSummary) => {
    const label = `${client.firstName} ${client.lastName ?? ""}`.trim() || "this client";
    if (!confirmDelete(`Delete client ${label}? This archives ${label} and removes them from the client book.`)) return;
    const res = await adminFetch(`/api/admin/crm/clients/${client.id}`, { method: "DELETE" });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) { setMessage(json.error || "Couldn't delete this client."); return; }
    setClients((list) => list.filter((item) => item.id !== client.id));
    setMessage(`Deleted client ${label}.`);
  };

  const dismiss = async (reminder: Reminder) => {
    setReminders((list) => list.filter((item) => item.key !== reminder.key));
    await adminFetch("/api/admin/crm/reminders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ clientId: reminder.clientId, key: reminder.key }) });
  };

  const importFile = async (file: File) => {
    const body = new FormData();
    body.set("file", file);
    const res = await adminFetch("/api/admin/crm/import", { method: "POST", body });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) { setMessage(json.error || "Couldn't read that workbook."); return; }
    router.push(`/admin/clients/${json.clientId}/orders/${json.order.id}`);
  };

  return (
    <main className="min-h-screen bg-[#070707] text-white">
      <Navigation />
      <section className="mx-auto max-w-6xl px-4 pb-24 pt-28 sm:px-6 lg:px-10">
        <div className="mb-2 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="mb-3 block text-[11px] tracking-[0.3em] uppercase text-[#BDA055]">Atelier</span>
            <h1 className="font-cinzel text-4xl">Clients</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <label className="cursor-pointer">
              <GhostButton className="pointer-events-none">Import Excel</GhostButton>
              <input type="file" accept=".xlsx" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (file) importFile(file); }} />
            </label>
            <GhostButton onClick={seed}>Add example</GhostButton>
            <GoldButton onClick={() => setShowNew((value) => !value)}>New client</GoldButton>
          </div>
        </div>
        <AdminTabs />

        <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="In production" value={String(summary.production)} />
          <Stat label="Fittings ahead" value={String(summary.fittings)} />
          <Stat label="Deliveries" value={String(summary.deliveries)} />
          <Stat label="Balances due" value={formatMoney(summary.balance)} />
        </div>

        {reminders.length > 0 ? (
          <div className="mb-8 border border-[#BDA055]/25 bg-[#BDA055]/[0.05] p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="text-[11px] tracking-[0.18em] uppercase text-[#BDA055]">Reminders</p>
              <p className="text-xs text-white/40">{mailConfigured ? "A morning email also goes to the atelier inbox." : "Shown here only — email needs SMTP_USER and SMTP_PASS."}</p>
            </div>
            <ul className="space-y-2">
              {reminders.slice(0, 6).map((reminder) => (
                <li key={reminder.key} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <Link href={reminder.orderId ? `/admin/clients/${reminder.clientId}/orders/${reminder.orderId}` : `/admin/clients/${reminder.clientId}`} className="hover:text-[#BDA055]">
                    <span className={reminder.severity === "overdue" ? "text-amber-200" : ""}>{reminder.title}</span>
                    <span className="text-white/45"> · {reminder.clientName} · {reminder.detail}</span>
                  </Link>
                  <button type="button" className="text-[10px] tracking-[0.14em] uppercase text-white/40" onClick={() => dismiss(reminder)}>Dismiss</button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {showNew ? (
          <div className="mb-8 border border-white/10 p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <input className={inputClass} placeholder="First name *" value={draft.first_name} onChange={(e) => setDraft({ ...draft, first_name: e.target.value })} />
              <input className={inputClass} placeholder="Last name" value={draft.last_name} onChange={(e) => setDraft({ ...draft, last_name: e.target.value })} />
              <input className={inputClass} placeholder="Email" value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} />
              <input className={inputClass} placeholder="Phone" value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} />
              <input className={inputClass} placeholder="Customer code" value={draft.customer_code} onChange={(e) => setDraft({ ...draft, customer_code: e.target.value })} />
            </div>
            <GoldButton className="mt-4" disabled={!draft.first_name.trim()} onClick={create}>Create and open</GoldButton>
          </div>
        ) : null}

        <div className="mb-4 grid gap-3 lg:grid-cols-[1.4fr_repeat(4,minmax(0,0.7fr))]">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
            <input className={`${inputClass} pl-9`} placeholder="Search name, code, phone, order number" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <select className={inputClass} value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">All garments</option>
            <option value="suit">Suit</option>
            <option value="shirt">Shirt</option>
            <option value="coat">Coat</option>
          </select>
          <select className={inputClass} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {ORDER_STATUSES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
          <input type="date" className={inputClass} value={from} onChange={(e) => setFrom(e.target.value)} aria-label="Delivery from" />
          <input type="date" className={inputClass} value={to} onChange={(e) => setTo(e.target.value)} aria-label="Delivery to" />
        </div>

        {message ? <p className="mb-6 border border-amber-300/30 bg-amber-300/10 px-4 py-3 text-sm text-amber-100">{message}</p> : null}
        {loading ? <p className="text-sm text-white/40">Loading the book…</p> : filtered.length === 0 ? (
          <EmptyState
            title={clients.length === 0 ? "The book is empty" : "Nothing matches"}
            body={clients.length === 0 ? "Add a client, or open the example record to see how a suit order is laid out. The example is invented and marked as such." : "Try a different name, garment or delivery window."}
            action={clients.length === 0 ? <GoldButton onClick={seed}>Open the example client</GoldButton> : undefined}
          />
        ) : (
          <div className="grid gap-3">
            {filtered.map((client) => {
              const open = client.orders.filter((order) => order.status !== "delivered" && order.status !== "cancelled");
              const owed = client.orders.reduce((sum, order) => order.status === "cancelled" ? sum : sum + (orderBalance({ currency: "GBP", price: order.price, deposit: order.deposit, paidStatus: order.paidStatus }, order.invoiceAmountPaid) ?? 0), 0);
              return (
                <div key={client.id} className="flex flex-wrap items-start gap-4 border border-white/10 bg-gradient-to-br from-white/[0.04] to-transparent p-4">
                  <Link href={`/admin/clients/${client.id}`} className="flex min-w-0 flex-1 gap-4 transition hover:text-[#BDA055]">
                    <Avatar src={client.thumbnailUrl} initials={client.initials || "•"} alt="" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-cinzel text-xl">{client.firstName} {client.lastName}</p>
                        {client.isExample ? <ExampleMark /> : null}
                        {client.customerCode ? <span className="text-[10px] tracking-[0.14em] uppercase text-white/35">{client.customerCode}</span> : null}
                      </div>
                      <p className="mt-1 truncate text-sm text-white/45">{[client.email, client.phone].filter(Boolean).join(" · ") || "No contact yet"}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {open.slice(0, 3).map((order) => <StatusChip key={order.id} status={order.status} />)}
                        {client.nextBooking ? <span className="text-xs text-white/50">Next {client.nextBooking.date}</span> : null}
                        {owed > 0 ? <span className="text-xs text-[#BDA055]">{formatMoney(owed)} due</span> : null}
                      </div>
                    </div>
                  </Link>
                  <DeleteButton className="self-start" onClick={() => removeClient(client)}>Delete</DeleteButton>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-white/10 bg-white/[0.03] px-4 py-4">
      <p className="text-[10px] tracking-[0.16em] uppercase text-white/40">{label}</p>
      <p className="mt-1 font-cinzel text-2xl text-[#BDA055]">{value}</p>
    </div>
  );
}
