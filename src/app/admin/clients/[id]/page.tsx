"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Navigation } from "@/components/Navigation";
import { Correspondence } from "@/components/admin/crm/Correspondence";
import { Avatar, confirmDelete, DeleteButton, EmptyState, ExampleMark, FieldLabel, GhostButton, GoldButton, inputClass, StatusChip } from "@/components/admin/crm/pieces";
import { adminFetch } from "@/lib/admin-fetch";
import { parseDecimal } from "@/lib/crm/decimal";
import { resizeImageFile } from "@/lib/resize-image";
import { bodyFields, catalogueImageUrl, illustrationNote, measurementIllustration } from "@/lib/crm/catalogue";
import { Lightbox, OptionCards } from "@/components/admin/crm/pieces";
import {
  bellyWarning,
  formatMoney,
  orderBalance,
  orderLabel,
  type CrmDocument,
  type Order,
  type OrderType,
  type PhotoMeta,
} from "@/lib/crm/logic";

interface Photo { id: string; url: string | null; meta: PhotoMeta }
interface Booking {
  id: string;
  bookingDate: string;
  bookingTime: string;
  service: string;
  status: string;
  linked: boolean;
  reference?: string;
}

const TABS = ["Overview", "Orders", "Shape", "Measure", "Photos", "Bookings", "Mail", "Invoice"] as const;

export default function ClientProfilePage() {
  const params = useParams();
  const router = useRouter();
  const clientId = params?.id as string;
  const [client, setClient] = useState<Record<string, string | number | null>>({});
  const [doc, setDoc] = useState<CrmDocument | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [legacy, setLegacy] = useState(false);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Overview");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await adminFetch(`/api/admin/crm/clients/${clientId}`);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) { setMessage(json.error || "Couldn't open this client."); return; }
      setClient(json.client);
      setDoc(json.doc);
      setPhotos(json.photos ?? []);
      setBookings(json.bookings ?? []);
      setLegacy(Boolean(json.legacy));
    } catch (err) {
      setMessage(String(err).includes("NOT_SIGNED_IN") ? "Please sign in with your JANKS account." : "Couldn't open this client.");
    }
  }, [clientId]);

  useEffect(() => { load(); }, [load]);

  const save = async () => {
    if (!doc) return;
    setSaving(true);
    setMessage("");
    const res = await adminFetch(`/api/admin/crm/clients/${clientId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        first_name: client.first_name,
        last_name: client.last_name,
        email: client.email,
        phone: client.phone,
        height_cm: client.height_cm === "" || client.height_cm == null ? null : parseDecimal(client.height_cm, true),
        weight_kg: client.weight_kg === "" || client.weight_kg == null ? null : parseDecimal(client.weight_kg, true),
        notes: client.notes,
        doc,
      }),
    });
    const json = await res.json().catch(() => ({}));
    setSaving(false);
    setMessage(res.ok ? "Saved." : json.error || "Couldn't save.");
  };

  const newOrder = async (type: OrderType) => {
    const res = await adminFetch(`/api/admin/crm/clients/${clientId}/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) { setMessage(json.error || "Couldn't open an order."); return; }
    router.push(`/admin/clients/${clientId}/orders/${json.order.id}`);
  };

  const upload = async (file: File, meta: PhotoMeta) => {
    const dataUrl = await resizeImageFile(file);
    const res = await adminFetch(`/api/admin/crm/clients/${clientId}/photos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dataUrl, ...meta }),
    });
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      setMessage(json.error || "Couldn't upload that photo.");
      return;
    }
    load();
  };

  const clientLabel = `${client.first_name ?? ""} ${client.last_name ?? ""}`.trim() || "this client";

  const removeClient = async () => {
    if (!confirmDelete(`Delete client ${clientLabel}? This archives ${clientLabel} and removes them from the client book.`)) return;
    setRemoving(true);
    const res = await adminFetch(`/api/admin/crm/clients/${clientId}`, { method: "DELETE" });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setRemoving(false);
      setMessage(json.error || "Couldn't delete this client.");
      return;
    }
    router.push("/admin/clients");
  };

  const removeOrder = async (order: Order) => {
    const label = orderLabel(order);
    if (!confirmDelete(`Delete order ${label} for ${clientLabel}? This removes that order from ${clientLabel}.`)) return;
    const res = await adminFetch(`/api/admin/crm/clients/${clientId}/orders/${order.id}`, { method: "DELETE" });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) { setMessage(json.error || "Couldn't delete this order."); return; }
    setMessage(`Deleted order ${label}.`);
    load();
  };

  const removeBooking = async (booking: Booking) => {
    const label = `${booking.service} on ${booking.bookingDate} at ${booking.bookingTime}`;
    if (!confirmDelete(`Delete booking ${label} for ${clientLabel}? This removes that booking. The client is not emailed.`)) return;
    const res = await adminFetch(`/api/admin/bookings?id=${encodeURIComponent(booking.id)}`, { method: "DELETE" });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) { setMessage(json.error || "Couldn't delete this booking."); return; }
    setMessage(`Deleted booking ${label}.`);
    load();
  };

  if (!doc) {
    return (
      <main className="min-h-screen bg-[#070707] text-white">
        <Navigation />
        <section className="mx-auto max-w-6xl px-4 pt-32 text-sm text-white/50">{message || "Opening the client…"}</section>
      </main>
    );
  }

  const name = `${client.first_name ?? ""} ${client.last_name ?? ""}`.trim();
  const front = photos.find((photo) => photo.meta.kind === "front");
  const owed = doc.orders.reduce((sum, order) => order.status === "cancelled" ? sum : sum + (orderBalance(order.payment, order.invoice?.amountPaid) ?? 0), 0);

  return (
    <main className="min-h-screen bg-[#070707] text-white">
      <Navigation />
      <section className="mx-auto max-w-6xl px-4 pb-24 pt-28 sm:px-6 lg:px-10">
        <Link href="/admin/clients" className="text-[11px] tracking-[0.16em] uppercase text-white/40 hover:text-[#BDA055]">All clients</Link>
        <div className="mt-4 flex flex-wrap items-center gap-4 border border-white/10 bg-white/[0.03] p-4">
          <Avatar src={front?.url} initials={`${String(client.first_name ?? " ").charAt(0)}${String(client.last_name ?? "").charAt(0)}`.toUpperCase()} alt="" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-cinzel text-3xl">{name}</h1>
              {doc.isExample ? <ExampleMark /> : null}
            </div>
            <p className="mt-1 text-sm text-white/50">{[doc.customerCode, client.email, client.phone].filter(Boolean).join(" · ") || "Add contact details below"}</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] tracking-[0.16em] uppercase text-white/35">Outstanding</p>
            <p className="font-cinzel text-2xl text-[#BDA055]">{formatMoney(owed)}</p>
          </div>
          <DeleteButton disabled={removing} onClick={removeClient}>{removing ? "Deleting…" : "Delete"}</DeleteButton>
        </div>

        <div className="mt-4 flex gap-1 overflow-x-auto border-b border-white/10">
          {TABS.map((item) => (
            <button key={item} type="button" onClick={() => setTab(item)} className={`whitespace-nowrap px-4 py-3 text-[11px] tracking-[0.14em] uppercase ${tab === item ? "border-b-2 border-[#BDA055] text-white" : "text-white/40"}`}>{item}</button>
          ))}
        </div>

        {legacy ? <p className="mt-4 border border-white/10 px-4 py-3 text-sm text-white/60">An earlier measurement profile is still stored on this client. Saving here keeps it in the history and starts the order book alongside it.</p> : null}
        {message ? <p className="mt-4 text-sm text-[#BDA055]">{message}</p> : null}

        <div className="mt-6">
          {tab === "Overview" ? <Overview client={client} setClient={setClient} doc={doc} setDoc={setDoc} bookings={bookings} owed={owed} /> : null}
          {tab === "Orders" ? <Orders doc={doc} clientId={clientId} onCreate={newOrder} onDelete={removeOrder} /> : null}
          {tab === "Shape" ? <Shape doc={doc} setDoc={setDoc} /> : null}
          {tab === "Measure" ? <Measure doc={doc} setDoc={setDoc} /> : null}
          {tab === "Photos" ? <Photos photos={photos} onUpload={upload} /> : null}
          {tab === "Bookings" ? <Bookings clientId={clientId} bookings={bookings} orders={doc.orders} onChange={load} onDelete={removeBooking} /> : null}
          {tab === "Mail" ? <Correspondence clientId={clientId} /> : null}
          {tab === "Invoice" ? <Invoices doc={doc} clientId={clientId} /> : null}
        </div>
        {tab !== "Orders" && tab !== "Photos" && tab !== "Bookings" && tab !== "Mail" && tab !== "Invoice" ? (
          <GoldButton className="mt-6" disabled={saving} onClick={save}>{saving ? "Saving…" : "Save client"}</GoldButton>
        ) : null}
      </section>
    </main>
  );
}

function Overview({ client, setClient, doc, setDoc, bookings, owed }: { client: Record<string, string | number | null>; setClient: (value: Record<string, string | number | null>) => void; doc: CrmDocument; setDoc: (doc: CrmDocument) => void; bookings: Booking[]; owed: number }) {
  const next = bookings.find((booking) => booking.status !== "cancelled");
  const set = (key: string, value: string) => setClient({ ...client, [key]: value });
  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
      <div className="grid gap-3 sm:grid-cols-2">
        <label><FieldLabel>First name</FieldLabel><input className={inputClass} value={String(client.first_name ?? "")} onChange={(e) => set("first_name", e.target.value)} /></label>
        <label><FieldLabel>Last name</FieldLabel><input className={inputClass} value={String(client.last_name ?? "")} onChange={(e) => set("last_name", e.target.value)} /></label>
        <label><FieldLabel>Email</FieldLabel><input className={inputClass} value={String(client.email ?? "")} onChange={(e) => set("email", e.target.value)} /></label>
        <label><FieldLabel>Phone</FieldLabel><input className={inputClass} value={String(client.phone ?? "")} onChange={(e) => set("phone", e.target.value)} /></label>
        <label><FieldLabel>Customer code</FieldLabel><input className={inputClass} value={doc.customerCode} onChange={(e) => setDoc({ ...doc, customerCode: e.target.value })} /></label>
        <label><FieldLabel>Gender</FieldLabel>
          <select className={inputClass} value={doc.gender} onChange={(e) => setDoc({ ...doc, gender: e.target.value as CrmDocument["gender"] })}>
            <option value="">Unspecified</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </select>
        </label>
        <label><FieldLabel>Height (cm)</FieldLabel><input inputMode="decimal" autoComplete="off" className={inputClass} value={client.height_cm ?? ""} onChange={(e) => set("height_cm", e.target.value.replace(",", "."))} /></label>
        <label><FieldLabel>Weight (kg)</FieldLabel><input inputMode="decimal" autoComplete="off" className={inputClass} value={client.weight_kg ?? ""} onChange={(e) => set("weight_kg", e.target.value.replace(",", "."))} /></label>
        <label className="sm:col-span-2"><FieldLabel>Address</FieldLabel><input className={inputClass} value={doc.address} onChange={(e) => setDoc({ ...doc, address: e.target.value })} /></label>
        <label className="sm:col-span-2"><FieldLabel>Notes</FieldLabel><textarea className={`${inputClass} min-h-24`} value={String(client.notes ?? "")} onChange={(e) => set("notes", e.target.value)} /></label>
      </div>
      <div className="space-y-3">
        <div className="border border-white/10 p-4">
          <p className="text-[10px] tracking-[0.16em] uppercase text-white/40">Next booking</p>
          <p className="mt-1 text-sm">{next ? `${next.bookingDate} ${next.bookingTime} · ${next.service}` : "No linked or matching booking yet."}</p>
        </div>
        <div className="border border-white/10 p-4">
          <p className="text-[10px] tracking-[0.16em] uppercase text-white/40">Open orders</p>
          <p className="mt-1 font-cinzel text-2xl">{doc.orders.filter((order) => order.status !== "delivered" && order.status !== "cancelled").length}</p>
          <p className="text-sm text-[#BDA055]">{formatMoney(owed)} outstanding</p>
        </div>
      </div>
    </div>
  );
}

function Orders({ doc, clientId, onCreate, onDelete }: { doc: CrmDocument; clientId: string; onCreate: (type: OrderType) => void; onDelete: (order: Order) => void }) {
  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        <GoldButton onClick={() => onCreate("suit")}>New suit</GoldButton>
        <GhostButton onClick={() => onCreate("shirt")}>New shirt</GhostButton>
        <GhostButton onClick={() => onCreate("coat")}>New coat</GhostButton>
      </div>
      {doc.orders.length === 0 ? <EmptyState title="No orders yet" body="A suit can include trousers and a vest. A shirt and a coat are their own orders." /> : (
        <div className="space-y-3">
          {doc.orders.map((order) => {
            return (
            <div key={order.id} className="flex flex-wrap items-center justify-between gap-3 border border-white/10 p-4">
              <Link href={`/admin/clients/${clientId}/orders/${order.id}`} className="min-w-0 flex-1 hover:text-[#BDA055]">
                <p className="font-cinzel text-lg">{orderLabel(order)}</p>
                <p className="text-sm text-white/45">{order.orderDate || "No order date"}{order.deliveryDate ? ` · deliver ${order.deliveryDate}` : ""}</p>
                <p className="mt-1 text-xs text-[#BDA055]">Agreement available</p>
              </Link>
              <div className="flex items-center gap-3">
                <span className="text-sm text-[#BDA055]">{formatMoney(orderBalance(order.payment, order.invoice?.amountPaid))}</span>
                <StatusChip status={order.status} />
                <Link
                  href={`/admin/clients/${clientId}/orders/${order.id}/invoice`}
                  className="inline-flex items-center justify-center gap-2 border border-white/15 px-4 py-2.5 text-[11px] tracking-[0.16em] uppercase text-white/75 transition hover:border-[#BDA055]/60 hover:text-[#BDA055]"
                >
                  Invoice
                </Link>
                <DeleteButton onClick={() => onDelete(order)}>Delete</DeleteButton>
              </div>
            </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Invoices({ doc, clientId }: { doc: CrmDocument; clientId: string }) {
  if (doc.orders.length === 0) {
    return <EmptyState title="No invoices yet" body="Open an order for this client, then create the invoice from that order. The client’s name, email, phone, and order number are filled in there." />;
  }
  return (
    <div className="space-y-3">
      <p className="text-sm text-white/55">Each invoice belongs to one order. Open the order you are working on, and the client details are already filled in.</p>
      {doc.orders.map((order) => (
        <div key={order.id} className="flex flex-wrap items-center justify-between gap-3 border border-white/10 p-4">
          <div className="min-w-0 flex-1">
            <p className="font-cinzel text-lg">{orderLabel(order)}</p>
            <p className="text-sm text-white/45">
              {order.invoice?.invoiceNumber || order.invoiceNo
                ? `${order.invoice?.invoiceNumber || order.invoiceNo}${order.invoice ? " · saved on this order" : " · assigned, not saved yet"}`
                : "No invoice saved yet"}
            </p>
          </div>
          <Link
            href={`/admin/clients/${clientId}/orders/${order.id}/invoice`}
            className="inline-flex items-center justify-center gap-2 border border-white/15 px-4 py-2.5 text-[11px] tracking-[0.16em] uppercase text-white/75 transition hover:border-[#BDA055]/60 hover:text-[#BDA055]"
          >
            {order.invoice ? "Open invoice" : "Create invoice"}
          </Link>
        </div>
      ))}
    </div>
  );
}

function Shape({ doc, setDoc }: { doc: CrmDocument; setDoc: (doc: CrmDocument) => void }) {
  const fields = bodyFields("suit");
  return (
    <div className="space-y-8">
      {fields.map((field) => (
        <OptionCards key={field.id} field={field} value={doc.bodyShape[field.id]} onChange={(value) => setDoc({ ...doc, bodyShape: { ...doc.bodyShape, [field.id]: String(value) } })} />
      ))}
    </div>
  );
}

function Measure({ doc, setDoc }: { doc: CrmDocument; setDoc: (doc: CrmDocument) => void }) {
  const [zoom, setZoom] = useState<{ src: string; label: string; note: string | null } | null>(null);
  const blocks = Object.entries(doc.measurements);
  if (blocks.length === 0) return <EmptyState title="No measurements yet" body="Measurements are taken on an order and copied here from the latest session once an order is saved." />;
  return (
    <div className="space-y-8">
      {zoom ? <Lightbox src={zoom.src} label={zoom.label} description={zoom.note} onClose={() => setZoom(null)} /> : null}
      {blocks.map(([group, block]) => (
        <div key={group}>
          <h2 className="mb-3 font-cinzel text-xl capitalize">{group}</h2>
          {block.points.map((point) => {
            const figure = measurementIllustration(group, point.part);
            return (
            <div key={point.part} className="mt-2 grid grid-cols-[6.5rem_1fr_auto_auto] items-center gap-3 text-sm">
              {figure ? (
                <button type="button" className="bg-[#FAF9F7]" onClick={() => setZoom({ src: catalogueImageUrl(figure), label: point.part, note: illustrationNote(figure) })}>
                  <img src={catalogueImageUrl(figure)} alt={`Where to measure ${point.part}`} title={illustrationNote(figure) ?? undefined} className="h-28 w-full object-contain" />
                </button>
              ) : <span />}
              <span className="text-white/80">{point.part}</span>
              <span className="text-white/50">Body {point.body ?? "—"}</span>
              <span className="text-white/50">Finished {point.finished ?? "—"}</span>
            </div>
            );
          })}
          {bellyWarning(block) ? <p className="mt-3 text-sm text-amber-100">If you have a big belly, please provide measurements of the fullest part of the belly.</p> : null}
        </div>
      ))}
      <p className="text-xs text-white/35">Edit the numbers inside the order. This page shows the set copied onto the client.</p>
      <span className="hidden">{String(setDoc)}</span>
    </div>
  );
}

function Photos({ photos, onUpload }: { photos: Photo[]; onUpload: (file: File, meta: PhotoMeta) => Promise<void> }) {
  const slots: { kind: PhotoMeta["kind"]; label: string }[] = [
    { kind: "front", label: "Front" },
    { kind: "side", label: "Side" },
    { kind: "back", label: "Back" },
  ];
  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        {slots.map((slot) => {
          const photo = photos.find((item) => item.meta.kind === slot.kind);
          return (
            <label key={slot.kind} className="cursor-pointer border border-white/10">
              <span className="block aspect-[3/4] bg-[#111]">
                {photo?.url ? <img src={photo.url} alt={slot.label} className="h-full w-full object-contain" /> : <span className="grid h-full place-items-center text-[11px] tracking-[0.16em] uppercase text-white/30">{slot.label}</span>}
              </span>
              <span className="block px-3 py-2 text-[11px] tracking-[0.14em] uppercase text-[#BDA055]">Add {slot.label}</span>
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => { const file = e.target.files?.[0]; if (file) onUpload(file, { kind: slot.kind, orderId: null, caption: slot.label }); }} />
            </label>
          );
        })}
      </div>
      <label className="block cursor-pointer border border-dashed border-[#BDA055]/30 px-4 py-8 text-center text-sm text-white/50">
        Drop design pictures
        <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { for (const file of Array.from(e.target.files ?? [])) onUpload(file, { kind: "design", orderId: null, caption: "Design" }); }} />
      </label>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {photos.filter((photo) => photo.meta.kind === "design").map((photo) => photo.url ? <img key={photo.id} src={photo.url} alt="" className="aspect-square bg-[#f6f1e7] object-contain" /> : null)}
      </div>
    </div>
  );
}

function Bookings({ clientId, bookings, orders, onChange, onDelete }: { clientId: string; bookings: Booking[]; orders: { id: string; orderNo: string; type: OrderType }[]; onChange: () => void; onDelete: (booking: Booking) => void }) {
  const link = async (bookingId: string, unlink = false) => {
    await adminFetch(`/api/admin/crm/clients/${clientId}/bookings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingId, unlink, orderId: orders[0]?.id }),
    });
    onChange();
  };
  if (bookings.length === 0) return <EmptyState title="No matching bookings" body="Bookings with the same email or phone appear here. You can also link one from the Bookings tab." />;
  return (
    <div className="space-y-3">
      {bookings.map((booking) => (
        <div key={booking.id} className="flex flex-wrap items-center justify-between gap-3 border border-white/10 p-4">
          <div>
            <p className="font-cinzel">{booking.service}</p>
            <p className="text-sm text-white/50">{booking.bookingDate} · {booking.bookingTime} · {booking.status}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/bookings" className="border border-white/15 px-3 py-2 text-[11px] tracking-[0.14em] uppercase">Open bookings</Link>
            <GhostButton onClick={() => link(booking.id, booking.linked)}>{booking.linked ? "Unlink" : "Link"}</GhostButton>
            <DeleteButton onClick={() => onDelete(booking)}>Delete</DeleteButton>
          </div>
        </div>
      ))}
    </div>
  );
}
