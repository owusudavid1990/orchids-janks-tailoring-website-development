"use client";

import { useEffect, useState } from "react";
import { catalogueImageUrl, findOption, garmentFields, isMonogramField } from "@/lib/crm/catalogue";
import { buildTicket } from "@/lib/crm/ticket";
import { formatMoney, orderBalance, orderLabel, styleList, type CrmDocument, type Order } from "@/lib/crm/logic";
import { adminFetch } from "@/lib/admin-fetch";

export function useOrderPrint(clientId: string, orderId: string) {
  const [state, setState] = useState<{ name: string; order: Order; doc: CrmDocument; photos: { url: string | null; meta: { kind: string; orderId: string | null; caption: string } }[] } | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    adminFetch(`/api/admin/crm/clients/${clientId}`).then(async (res) => {
      const json = await res.json().catch(() => ({}));
      if (!res.ok) { setError(json.error || "Couldn't open this order."); return; }
      const order = (json.doc.orders as Order[]).find((item) => item.id === orderId);
      if (!order) { setError("Order not found."); return; }
      setState({
        name: `${json.client.first_name} ${json.client.last_name ?? ""}`.trim(),
        order,
        doc: json.doc,
        photos: json.photos ?? [],
      });
    }).catch(() => setError("Please sign in with your JANKS account."));
  }, [clientId, orderId]);
  return { state, error };
}

export function OrderCard({ clientId, orderId }: { clientId: string; orderId: string }) {
  const { state, error } = useOrderPrint(clientId, orderId);
  if (error) return <p className="p-8 text-sm">{error}</p>;
  if (!state) return <p className="p-8 text-sm text-white/50">Preparing the card…</p>;
  const { order, name, doc, photos } = state;
  const groups = order.type === "suit" ? ["jacket", "trousers", "vest"] : order.type === "coat" ? ["jacket"] : ["shirt"];
  return (
    <article className="mx-auto max-w-3xl bg-white px-6 py-8 text-black print:max-w-none print:px-0">
      <header className="flex items-end justify-between border-b border-[#BDA055] pb-4">
        <div>
          <p className="text-[11px] tracking-[0.28em] uppercase text-[#8a7040]">JANKS Tailoring</p>
          <h1 className="font-cinzel text-3xl">{name}</h1>
          <p className="text-sm text-black/60">{doc.customerCode} · {orderLabel(order)} · {order.deliveryDate || "Delivery not set"}</p>
        </div>
        {doc.isExample || order.isExample ? <p className="text-xs tracking-[0.14em] uppercase text-[#8a7040]">Example — not a real client</p> : null}
      </header>
      <button type="button" onClick={() => window.print()} className="no-print mt-4 border border-black px-4 py-2 text-[11px] tracking-[0.16em] uppercase">Save as PDF</button>
      <section className="mt-6 grid grid-cols-3 gap-3">
        {(["front", "side", "back"] as const).map((kind) => {
          const photo = photos.find((item) => item.meta.kind === kind);
          return photo?.url ? <img key={kind} src={photo.url} alt={kind} className="aspect-[3/4] w-full object-contain bg-[#f6f1e7]" /> : <div key={kind} className="grid aspect-[3/4] place-items-center bg-[#f6f1e7] text-[10px] tracking-[0.16em] uppercase text-black/40">{kind}</div>;
        })}
      </section>
      <section className="mt-6">
        <h2 className="font-cinzel text-xl">Chosen style</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {groups.flatMap((group) => garmentFields(order.type, group).filter((field) => !isMonogramField(field.id)).flatMap((field) => {
            const values = styleList(order.style[field.id]);
            return values.map((value) => {
              const option = findOption(field, value);
              return (
                <figure key={`${field.id}-${value}`} className="border border-black/10 p-2">
                  {option?.image ? <img src={catalogueImageUrl(option.image)} alt={`${option.label} illustration`} title={option.note ?? undefined} className="aspect-square w-full bg-[#FAF9F7] object-contain" /> : null}
                  <figcaption className="mt-1 text-[11px] leading-snug"><span className="block text-black/45">{field.label}</span>{option?.label || value}{option?.note ? <span className="mt-1 block text-[10px] leading-snug text-black/50">{option.note}</span> : null}</figcaption>
                </figure>
              );
            });
          }))}
        </div>
      </section>
      {order.recommendedStyle.frontStyle || order.recommendedStyle.galleryStyle ? (
        <p className="mt-4 text-sm">Recommended style: {order.recommendedStyle.galleryStyle || order.recommendedStyle.frontStyle} {order.recommendedStyle.backStyle || ""}</p>
      ) : null}
      <section className="mt-6 grid gap-4 sm:grid-cols-2">
        {Object.entries(order.measurements).map(([group, block]) => (
          <div key={group}>
            <h2 className="font-cinzel text-lg capitalize">{group}</h2>
            <ul className="mt-2 text-sm">
              {block.points.filter((point) => point.body != null || point.finished != null).map((point) => (
                <li key={point.part} className="flex justify-between gap-3 border-b border-black/5 py-1"><span>{point.part}</span><span>{point.body ?? "—"} / {point.finished ?? "—"} {block.unit}</span></li>
              ))}
            </ul>
          </div>
        ))}
      </section>
      {order.monogram.content ? <p className="mt-6 text-sm">Monogram: {order.monogram.content} · {order.monogram.font} · {order.monogram.color} · {order.monogram.position}</p> : null}
      {order.specialRequirements ? <p className="mt-4 text-sm"><strong>Special requirements. </strong>{order.specialRequirements}</p> : null}
      <p className="mt-6 text-sm">Price {formatMoney(order.payment.price)} · Deposit {formatMoney(order.payment.deposit)} · Balance {formatMoney(orderBalance(order.payment, order.invoice?.amountPaid))}</p>
      <style>{`@media print { .no-print, nav, header { display: none !important } body { background: white } }`}</style>
    </article>
  );
}

export function TicketView({ clientId, orderId }: { clientId: string; orderId: string }) {
  const { state, error } = useOrderPrint(clientId, orderId);
  if (error) return <p className="p-8 text-sm">{error}</p>;
  if (!state) return <p className="p-8 text-sm text-white/50">Preparing the ticket…</p>;
  const ticket = buildTicket(state.order, state.name);
  let section = "";
  return (
    <article className="mx-auto max-w-4xl bg-white px-6 py-8 text-black print:max-w-none">
      <p className="text-[11px] tracking-[0.28em] uppercase text-[#8a7040]">JANKS Tailoring</p>
      <h1 className="font-cinzel text-3xl">{ticket.title}</h1>
      <p className="text-sm text-black/60">{state.name} · {orderLabel(state.order)}</p>
      {state.doc.isExample ? <p className="mt-2 text-xs tracking-[0.14em] uppercase">Example — not a real client</p> : null}
      <button type="button" onClick={() => window.print()} className="no-print mt-4 border border-black px-4 py-2 text-[11px] tracking-[0.16em] uppercase">Print ticket</button>
      <table className="mt-6 w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-black text-left text-[10px] tracking-[0.14em] uppercase">
            <th className="py-2 pr-3">Section</th>
            <th className="py-2 pr-3">Detail</th>
            <th className="py-2 pr-3">English</th>
            <th className="py-2">Factory</th>
          </tr>
        </thead>
        <tbody>
          {ticket.rows.map((row, index) => {
            const show = row.section !== section;
            section = row.section;
            return (
              <tr key={index} className="border-b border-black/10 align-top">
                <td className="py-2 pr-3 text-black/45">{show ? row.section : ""}</td>
                <td className="py-2 pr-3">{row.label}</td>
                <td className="py-2 pr-3">{row.english}</td>
                <td className="py-2">{row.chinese}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {ticket.adjustments.length > 0 ? (
        <section className="mt-6">
          <h2 className="font-cinzel text-xl">Pattern adjustments</h2>
          <ul className="mt-2 text-sm">
            {ticket.adjustments.map((item) => <li key={item.label}>{item.label} {item.purpose ? `(${item.purpose})` : ""} — {item.value}</li>)}
          </ul>
        </section>
      ) : null}
      <p className="mt-8 text-xs text-black/50">Factory destination: {ticket.destination}. This line is for the workroom export only.</p>
      <style>{`@media print { .no-print, nav, header { display: none !important } body { background: white } }`}</style>
    </article>
  );
}
