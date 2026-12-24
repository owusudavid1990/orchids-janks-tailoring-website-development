"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { adminFetch } from "@/lib/admin-fetch";
import {
  bodyFields,
  catalogueImageUrl,
  galleries,
  illustrationNote,
  measurementIllustration,
  galleryLabel,
  garmentFields,
  isMonogramField,
  patternAdjustments,
  quantityChoices,
} from "@/lib/crm/catalogue";
import {
  agreementReadiness,
  bellyWarning,
  formatMoney,
  missingRequirements,
  orderBalance,
  orderLabel,
  ORDER_STATUSES,
  styleList,
  withStatus,
  type Order,
  type OrderStatus,
  type PhotoMeta,
} from "@/lib/crm/logic";
import { Correspondence } from "@/components/admin/crm/Correspondence";
import { InvoiceEditor } from "@/components/admin/crm/InvoiceEditor";
import { confirmDelete, DeleteButton, FieldLabel, GhostButton, GoldButton, inputClass, Lightbox, OptionCards, StatusChip } from "@/components/admin/crm/pieces";

interface Photo {
  id: string;
  url: string | null;
  meta: PhotoMeta;
}

const SIGN_OFF = [
  ["formMaker", "Form maker"],
  ["reviewTailor", "Review tailor"],
  ["patternDesigner", "Pattern designer"],
  ["merchandiser", "Merchandiser"],
  ["qualityInspector", "Quality inspector"],
  ["warehouseKeeper", "Warehouse keeper"],
] as const;

export function OrderEditor({
  clientId,
  clientName,
  order,
  photos,
  saving,
  message,
  onChange,
  onSave,
  onUpload,
}: {
  clientId: string;
  clientName: string;
  order: Order;
  photos: Photo[];
  saving: boolean;
  message: string;
  onChange: (order: Order) => void;
  onSave: () => void;
  onUpload: (file: File, meta: PhotoMeta) => Promise<void>;
}) {
  const router = useRouter();
  const sections = useMemo(() => sectionList(order), [order]);
  const [section, setSection] = useState(sections[0]?.id ?? "header");
  const [removing, setRemoving] = useState(false);
  const [actionError, setActionError] = useState("");
  const active = sections.find((item) => item.id === section) ?? sections[0];
  const missing = missingRequirements(order, clientName);
  const balance = orderBalance(order.payment);
  const agreement = agreementReadiness(order);

  const setHeader = (key: string, value: string) => onChange({ ...order, header: { ...order.header, [key]: value } });
  const setStyle = (id: string, value: string | string[]) => onChange({ ...order, style: { ...order.style, [id]: value } });

  const removeOrder = async () => {
    const label = orderLabel(order);
    const who = clientName || "this client";
    if (!confirmDelete(`Delete order ${label} for ${who}? This removes that order from ${who}.`)) return;
    setRemoving(true);
    setActionError("");
    try {
      const res = await adminFetch(`/api/admin/crm/clients/${clientId}/orders/${order.id}`, { method: "DELETE" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setActionError(json.error || "Couldn't delete this order.");
        setRemoving(false);
        return;
      }
      router.push(`/admin/clients/${clientId}`);
    } catch {
      setActionError("Couldn't delete this order.");
      setRemoving(false);
    }
  };

  return (
    <div className="pb-24">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] tracking-[0.22em] uppercase text-[#BDA055]">
            <Link href={`/admin/clients/${clientId}`} className="hover:underline">{clientName}</Link>
            <span className="text-white/30"> / </span>
            {order.type}
          </p>
          <h1 className="mt-1 font-cinzel text-3xl">{order.orderNo || "New order"}</h1>
          <p className={`mt-2 max-w-xl text-sm ${agreement.ready ? "text-[#BDA055]" : "text-amber-100/90"}`}>{agreement.reason}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusChip status={order.status} />
          <Link
            href={`/admin/clients/${clientId}/orders/${order.id}/agreement`}
            className="inline-flex items-center justify-center gap-2 border border-white/15 px-4 py-2.5 text-[11px] tracking-[0.16em] uppercase text-white/75 transition hover:border-[#BDA055]/60 hover:text-[#BDA055]"
          >
            Agreement
          </Link>
          <Link
            href={`/admin/clients/${clientId}/orders/${order.id}/invoice`}
            className="inline-flex items-center justify-center gap-2 border border-white/15 px-4 py-2.5 text-[11px] tracking-[0.16em] uppercase text-white/75 transition hover:border-[#BDA055]/60 hover:text-[#BDA055]"
          >
            Invoice
          </Link>
          <GhostButton onClick={() => window.open(`/admin/clients/${clientId}/orders/${order.id}/card`, "_blank")}>PDF card</GhostButton>
          <GhostButton onClick={() => window.open(`/admin/clients/${clientId}/orders/${order.id}/ticket`, "_blank")}>Factory ticket</GhostButton>
          <GhostButton onClick={() => downloadExcel(clientId, order.id, order.orderNo || order.type)}>Excel</GhostButton>
          <DeleteButton disabled={removing} onClick={removeOrder}>{removing ? "Deleting…" : "Delete"}</DeleteButton>
        </div>
      </div>

      <div className="sticky top-20 z-20 -mx-4 mb-6 overflow-x-auto border-y border-white/10 bg-black/90 px-4 py-2 backdrop-blur sm:mx-0 sm:rounded-full sm:border sm:px-2">
        <div className="flex w-max gap-1">
          {sections.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`whitespace-nowrap px-3 py-2 text-[11px] tracking-[0.12em] uppercase ${
                item.id === active?.id ? "bg-[#BDA055] text-black" : "text-white/55 hover:text-white"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {missing.length > 0 && order.status !== "draft" ? (
        <p className="mb-4 border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">{missing.join(" · ")}</p>
      ) : null}

      <div className="border border-white/10 bg-white/[0.02] p-4 sm:p-6">
        {active?.id === "header" ? <Header order={order} onChange={onChange} setHeader={setHeader} /> : null}
        {active?.id === "jacket" || active?.id === "shirt" || active?.id === "coat" ? (
          <StyleGroup type={order.type} group={active.id === "coat" ? "jacket" : active.id} order={order} photos={photos} setStyle={setStyle} onUpload={onUpload} />
        ) : null}
        {active?.id === "trousers" ? <StyleGroup type="suit" group="trousers" order={order} photos={photos} setStyle={setStyle} onUpload={onUpload} /> : null}
        {active?.id === "vest" ? (
          <div className="space-y-8">
            <StyleGroup type="suit" group="vest" order={order} photos={photos} setStyle={setStyle} onUpload={onUpload} />
            <ChoiceGrid title="Recommended styles — you can also choose a style directly" items={galleries().vest} selected={order.recommendedStyle.galleryStyle} onPick={(label) => onChange({ ...order, recommendedStyle: { ...order.recommendedStyle, galleryStyle: label } })} />
          </div>
        ) : null}
        {active?.id === "gallery" ? <CoatGallery order={order} onChange={onChange} /> : null}
        {active?.id === "measure" ? <Measurements order={order} onChange={onChange} /> : null}
        {active?.id === "shape" ? <BodyShape order={order} onChange={onChange} /> : null}
        {active?.id === "monogram" ? <Monogram order={order} onChange={onChange} setStyle={setStyle} photos={photos} onUpload={onUpload} /> : null}
        {active?.id === "photos" ? <PhotoWell order={order} photos={photos} onUpload={onUpload} /> : null}
        {active?.id === "notes" ? <Notes order={order} onChange={onChange} /> : null}
        {active?.id === "payment" ? <Payment order={order} onChange={onChange} balance={balance} /> : null}
        {active?.id === "timeline" ? <Timeline order={order} onChange={onChange} /> : null}
        {active?.id === "factory" ? <Factory order={order} onChange={onChange} /> : null}
        {active?.id === "mail" ? <Correspondence clientId={clientId} orderId={order.id} /> : null}
        {active?.id === "invoice" ? <InvoiceEditor clientId={clientId} orderId={order.id} embedded /> : null}
      </div>

      {actionError ? <p className="mt-4 text-sm text-amber-100">{actionError}</p> : null}
      {message ? <p className="mt-4 text-sm text-[#BDA055]">{message}</p> : null}

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-black/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <p className="hidden text-sm text-white/50 sm:block">
            {balance == null ? "No price yet" : `Balance ${formatMoney(balance)}`}
          </p>
          <GoldButton onClick={onSave} disabled={saving} className="ml-auto min-w-32">
            {saving ? "Saving…" : "Save order"}
          </GoldButton>
        </div>
      </div>
    </div>
  );
}

async function downloadExcel(clientId: string, orderId: string, name: string) {
  const res = await adminFetch(`/api/admin/crm/clients/${clientId}/orders/${orderId}/excel`);
  if (!res.ok) return;
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `janks-${name}.xlsx`;
  link.click();
  URL.revokeObjectURL(url);
}

function sectionList(order: Order) {
  const items = [
    { id: "header", label: "Header" },
    { id: "mail", label: "Mail" },
    { id: "invoice", label: "Invoice" },
    { id: order.type === "suit" ? "jacket" : order.type, label: order.type === "suit" ? "Jacket" : order.type === "shirt" ? "Shirt" : "Coat" },
  ];
  if (order.type === "suit") {
    items.push({ id: "trousers", label: "Trousers" }, { id: "vest", label: "Vest" });
  }
  if (order.type === "coat") items.push({ id: "gallery", label: "Styles" });
  items.push(
    { id: "measure", label: "Measure" },
    { id: "shape", label: "Shape" },
    { id: "monogram", label: "Monogram" },
    { id: "photos", label: "Photos" },
    { id: "notes", label: "Notes" },
    { id: "payment", label: "Payment" },
    { id: "timeline", label: "Timeline" },
    { id: "factory", label: "Factory" },
  );
  return items;
}

function Header({ order, onChange, setHeader }: { order: Order; onChange: (order: Order) => void; setHeader: (key: string, value: string) => void }) {
  const qty = quantityChoices();
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label>
        <FieldLabel>Order number</FieldLabel>
        <input className={inputClass} value={order.orderNo} onChange={(e) => onChange({ ...order, orderNo: e.target.value })} />
        <span className="mt-1 block text-[11px] text-white/40">Assigned automatically when the order is opened.</span>
      </label>
      <label>
        <FieldLabel>Status</FieldLabel>
        <select className={inputClass} value={order.status} onChange={(e) => onChange(withStatus(order, e.target.value as OrderStatus))}>
          {ORDER_STATUSES.map((status) => <option key={status.id} value={status.id}>{status.label}</option>)}
        </select>
      </label>
      <label><FieldLabel required>Order date</FieldLabel><input type="date" className={inputClass} value={order.orderDate} onChange={(e) => onChange({ ...order, orderDate: e.target.value })} /></label>
      <label><FieldLabel required>Delivery date</FieldLabel><input type="date" className={inputClass} value={order.deliveryDate} onChange={(e) => onChange({ ...order, deliveryDate: e.target.value })} /></label>
      {order.type === "suit" ? (
        <>
          <Qty label="Jacket qty" value={order.header.jacketQty} options={qty} onChange={(value) => setHeader("jacketQty", value)} />
          <Qty label="Trousers qty" value={order.header.pantsQty} options={qty} onChange={(value) => setHeader("pantsQty", value)} />
          <Qty label="Vest qty" value={order.header.vestQty} options={["0", ...qty]} onChange={(value) => setHeader("vestQty", value)} />
          <Text label="Jacket fabric" required value={order.header.jacketFabricCode} onChange={(value) => setHeader("jacketFabricCode", value)} />
          <Text label="Trousers fabric" value={order.header.pantsFabric} onChange={(value) => setHeader("pantsFabric", value)} />
          <Text label="Lining" required value={order.header.liningCode} onChange={(value) => setHeader("liningCode", value)} />
          <Text label="Jacket buttons" required value={order.header.jacketButtons} onChange={(value) => setHeader("jacketButtons", value)} />
          <Text label="Trousers buttons" value={order.header.pantsButtons} onChange={(value) => setHeader("pantsButtons", value)} />
        </>
      ) : null}
      {order.type === "shirt" ? (
        <>
          <Qty label="Quantity" value={order.header.quantity} options={qty} onChange={(value) => setHeader("quantity", value)} />
          <Text label="Fabric code" required value={order.header.fabricCode} onChange={(value) => setHeader("fabricCode", value)} />
          <Text label="Button code" value={order.header.buttonCode} onChange={(value) => setHeader("buttonCode", value)} />
          <Text label="Contrast fabric" value={order.header.contrastFabricCode} onChange={(value) => setHeader("contrastFabricCode", value)} />
          <Text label="Collar length" value={order.header.collarLength} onChange={(value) => setHeader("collarLength", value)} />
        </>
      ) : null}
      {order.type === "coat" ? (
        <>
          <Qty label="Quantity" value={order.header.quantity} options={qty} onChange={(value) => setHeader("quantity", value)} />
          <Text label="Fabric code" required value={order.header.jacketFabricCode} onChange={(value) => setHeader("jacketFabricCode", value)} />
          <Text label="Lining" required value={order.header.liningCode} onChange={(value) => setHeader("liningCode", value)} />
          <Text label="Buttons" required value={order.header.jacketButtons} onChange={(value) => setHeader("jacketButtons", value)} />
          <Text label="Satin colour" value={order.header.tuxedoSatinColor} onChange={(value) => setHeader("tuxedoSatinColor", value)} />
        </>
      ) : null}
    </div>
  );
}

function Text({ label, value, onChange, required }: { label: string; value?: string; onChange: (value: string) => void; required?: boolean }) {
  return <label><FieldLabel required={required}>{label}</FieldLabel><input className={inputClass} value={value ?? ""} onChange={(e) => onChange(e.target.value)} /></label>;
}
function Qty({ label, value, options, onChange }: { label: string; value?: string; options: string[]; onChange: (value: string) => void }) {
  return (
    <label>
      <FieldLabel>{label}</FieldLabel>
      <select className={inputClass} value={value ?? ""} onChange={(e) => onChange(e.target.value)}>
        <option value="">—</option>
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
      </select>
    </label>
  );
}

function StyleGroup({
  type, group, order, photos, setStyle, onUpload,
}: {
  type: Order["type"];
  group: string;
  order: Order;
  photos: Photo[];
  setStyle: (id: string, value: string | string[]) => void;
  onUpload: (file: File, meta: PhotoMeta) => Promise<void>;
}) {
  const fields = garmentFields(type, group).filter((field) => !field.advanced && !isMonogramField(field.id));
  const advanced = garmentFields(type, group).filter((field) => field.advanced);
  return (
    <div className="space-y-8">
      {group === "vest" ? (
        <p className="text-sm text-white/50">Vest fabric, lining and buttons can stay “same as jacket” in the header. Set the vest quantity above zero when this waistcoat is part of the order.</p>
      ) : null}
      {fields.map((field) => (
        <OptionCards
          key={field.id}
          field={field}
          value={order.style[field.id]}
          onChange={(value) => setStyle(field.id, value)}
          specialSrc={photos.find((photo) => photo.meta.caption === `special:${field.id}`)?.url}
          onSpecialFile={(file) => onUpload(file, { kind: "design", orderId: order.id, caption: `special:${field.id}` })}
        />
      ))}
      {advanced.length > 0 ? (
        <details>
          <summary className="cursor-pointer text-[11px] tracking-[0.14em] uppercase text-white/45">Advanced / factory</summary>
          <div className="mt-4 space-y-6">
            {advanced.map((field) => (
              <OptionCards key={field.id} field={field} value={order.style[field.id]} onChange={(value) => setStyle(field.id, value)} />
            ))}
          </div>
        </details>
      ) : null}
    </div>
  );
}

function CoatGallery({ order, onChange }: { order: Order; onChange: (order: Order) => void }) {
  const set = (key: "frontStyle" | "backStyle", label: string) => onChange({ ...order, recommendedStyle: { ...order.recommendedStyle, [key]: label } });
  return (
    <div className="space-y-8">
      <ChoiceGrid title="Recommended front styles — you can also choose a style directly" items={galleries().coatFront} selected={order.recommendedStyle.frontStyle} onPick={(label) => set("frontStyle", label)} />
      <ChoiceGrid title="Recommended back styles" items={galleries().coatBack} selected={order.recommendedStyle.backStyle} onPick={(label) => set("backStyle", label)} />
    </div>
  );
}

function ChoiceGrid({ title, items, selected, onPick }: { title: string; items: { label: string; image: string; note?: string | null }[]; selected?: string; onPick: (label: string) => void }) {
  const [zoom, setZoom] = useState<{ src: string; label: string; note?: string | null } | null>(null);
  return (
    <div>
      <p className="mb-3 text-[11px] tracking-[0.14em] uppercase text-white/50">{title}</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4" role="radiogroup" aria-label={title}>
        {items.map((item) => {
          const label = galleryLabel(item.label);
          const on = selected === label;
          return (
            <button type="button" key={item.image} role="radio" aria-checked={on} onClick={() => onPick(label)} className={`border p-2 text-left ${on ? "border-[#BDA055] bg-[#BDA055]/10" : "border-white/10"}`}>
              <span className="relative block aspect-[3/4] bg-[#FAF9F7]">
                <img src={catalogueImageUrl(item.image)} alt={`${label} illustration`} className="h-full w-full object-contain" />
                <span role="button" tabIndex={0} className="absolute right-1 top-1 bg-black/70 px-1.5 py-1 text-[10px] text-white" onClick={(event) => { event.stopPropagation(); setZoom({ src: catalogueImageUrl(item.image), label, note: item.note }); }}>Zoom</span>
              </span>
              <span className="mt-2 block text-xs tracking-[0.12em] uppercase">{label}</span>
              {item.note ? <span className="mt-1 line-clamp-3 block text-[10px] leading-snug text-white/45" title={item.note}>{item.note}</span> : null}
            </button>
          );
        })}
      </div>
      {zoom ? <Lightbox src={zoom.src} label={zoom.label} description={zoom.note} onClose={() => setZoom(null)} /> : null}
    </div>
  );
}

function Measurements({ order, onChange }: { order: Order; onChange: (order: Order) => void }) {
  const [zoom, setZoom] = useState<{ src: string; label: string; note: string | null } | null>(null);
  const setPoint = (group: string, part: string, key: "body" | "finished", raw: string) => {
    const block = order.measurements[group];
    if (!block) return;
    const points = block.points.map((point) => point.part === part ? { ...point, [key]: raw === "" ? null : Number(raw) } : point);
    onChange({ ...order, measurements: { ...order.measurements, [group]: { ...block, points } } });
  };
  return (
    <div className="space-y-8">
      {zoom ? <Lightbox src={zoom.src} label={zoom.label} description={zoom.note} onClose={() => setZoom(null)} /> : null}
      {Object.entries(order.measurements).map(([group, block]) => (
        <div key={group}>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="font-cinzel text-xl capitalize">{group}</h2>
            <button type="button" className="text-[10px] tracking-[0.14em] uppercase text-[#BDA055]" onClick={() => onChange({ ...order, measurements: { ...order.measurements, [group]: { ...block, unit: block.unit === "cm" ? "inch" : "cm" } } })}>
              {block.unit}
            </button>
          </div>
          <div className="space-y-3">
          {block.points.map((point) => {
            const figure = measurementIllustration(group, point.part);
            return (
            <div key={point.part} className="grid grid-cols-[6.5rem_1fr] items-center gap-3 border border-white/10 p-2 sm:grid-cols-[7.5rem_1.2fr_1fr_1fr]">
              {figure ? (
                <button type="button" className="relative block bg-[#FAF9F7]" onClick={() => setZoom({ src: catalogueImageUrl(figure), label: point.part, note: illustrationNote(figure) })}>
                  <img src={catalogueImageUrl(figure)} alt={`Where to measure ${point.part}`} title={illustrationNote(figure) ?? undefined} className="h-32 w-full object-contain" />
                </button>
              ) : <span />}
              <span className="text-sm text-white/85">{point.part}</span>
              <label className="block"><span className="mb-1 block text-[10px] tracking-[0.14em] uppercase text-white/35">Body</span><input inputMode="decimal" className={inputClass} value={point.body ?? ""} onChange={(e) => setPoint(group, point.part, "body", e.target.value)} /></label>
              <label className="block"><span className="mb-1 block text-[10px] tracking-[0.14em] uppercase text-white/35">Finished</span><input inputMode="decimal" className={inputClass} value={point.finished ?? ""} onChange={(e) => setPoint(group, point.part, "finished", e.target.value)} /></label>
            </div>
            );
          })}
          </div>
          {bellyWarning(block) ? (
            <p className="mt-3 border border-amber-300/30 bg-amber-300/10 px-3 py-2 text-sm text-amber-100">If you have a big belly, please provide measurements of the fullest part of the belly.</p>
          ) : null}
        </div>
      ))}
    </div>
  );
}

function BodyShape({ order, onChange }: { order: Order; onChange: (order: Order) => void }) {
  const fields = bodyFields(order.type);
  if (fields.length === 0) return <p className="text-sm text-white/50">Shirt orders use the fit and collar choices. Body-shape notes are optional below.</p>;
  return (
    <div className="space-y-8">
      {fields.map((field) => (
        <OptionCards key={field.id} field={field} value={order.bodyShape[field.id]} onChange={(value) => onChange({ ...order, bodyShape: { ...order.bodyShape, [field.id]: String(value) } })} />
      ))}
    </div>
  );
}

function Monogram({ order, onChange, setStyle, photos, onUpload }: { order: Order; onChange: (order: Order) => void; setStyle: (id: string, value: string | string[]) => void; photos: Photo[]; onUpload: (file: File, meta: PhotoMeta) => Promise<void> }) {
  const family = order.type === "coat" ? "jacket" : order.type === "suit" ? "jacket" : "shirt";
  const fields = garmentFields(order.type, family);
  const fontField = fields.find((field) => /font/i.test(field.id));
  const positionField = fields.find((field) => /monogram position/i.test(field.id));
  return (
    <div className="space-y-6">
      <p className="text-sm text-white/50">Embroidery is an extra charge.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Text label="Words" value={order.monogram.content} onChange={(content) => onChange({ ...order, monogram: { ...order.monogram, content } })} />
        <Text label="Colour" value={order.monogram.color} onChange={(color) => onChange({ ...order, monogram: { ...order.monogram, color } })} />
      </div>
      {fontField ? (
        <OptionCards field={fontField} value={order.monogram.font} onChange={(value) => onChange({ ...order, monogram: { ...order.monogram, font: Array.isArray(value) ? value[0] : value } })} />
      ) : null}
      {positionField ? (
        <OptionCards field={positionField} value={order.style[positionField.id] || order.monogram.position} onChange={(value) => onChange({ ...order, style: { ...order.style, [positionField.id]: value }, monogram: { ...order.monogram, position: Array.isArray(value) ? value.join(" + ") : value } })} specialSrc={photos.find((photo) => photo.meta.caption === `special:${positionField.id}`)?.url} onSpecialFile={(file) => onUpload(file, { kind: "design", orderId: order.id, caption: `special:${positionField.id}` })} />
      ) : (
        <Text label="Position" value={order.monogram.position} onChange={(position) => onChange({ ...order, monogram: { ...order.monogram, position } })} />
      )}
    </div>
  );
}

function PhotoWell({ order, photos, onUpload }: { order: Order; photos: Photo[]; onUpload: (file: File, meta: PhotoMeta) => Promise<void> }) {
  const mine = photos.filter((photo) => !photo.meta.orderId || photo.meta.orderId === order.id);
  const slots: { kind: "front" | "side" | "back"; label: string }[] = [
    { kind: "front", label: "Front" },
    { kind: "side", label: "Side" },
    { kind: "back", label: "Back" },
  ];
  return (
    <div className="space-y-6">
      <p className="text-sm text-white/50">Height, weight and three photos: front, side and back.</p>
      <div className="grid gap-3 sm:grid-cols-3">
        {slots.map((slot) => {
          const photo = mine.find((item) => item.meta.kind === slot.kind);
          return (
            <label key={slot.kind} className="block cursor-pointer border border-white/10 bg-black/30">
              <span className="block aspect-[3/4] bg-[#111]">
                {photo?.url ? <img src={photo.url} alt={slot.label} className="h-full w-full object-contain" /> : <span className="grid h-full place-items-center text-[11px] tracking-[0.16em] uppercase text-white/30">{slot.label}</span>}
              </span>
              <span className="block px-3 py-2 text-[11px] tracking-[0.14em] uppercase text-[#BDA055]">Add {slot.label}</span>
              <input type="file" accept="image/*" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (file) onUpload(file, { kind: slot.kind, orderId: order.id, caption: slot.label }); }} />
            </label>
          );
        })}
      </div>
      <label className="block cursor-pointer border border-dashed border-[#BDA055]/40 px-4 py-6 text-center text-sm text-white/60">
        Style and design pictures
        <input type="file" accept="image/*" multiple className="sr-only" onChange={(event) => { for (const file of Array.from(event.target.files ?? [])) onUpload(file, { kind: "design", orderId: order.id, caption: "Design" }); }} />
      </label>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {mine.filter((photo) => photo.meta.kind === "design" && !photo.meta.caption.startsWith("special:")).map((photo) => (
          photo.url ? <img key={photo.id} src={photo.url} alt={photo.meta.caption || "Design"} className="aspect-square w-full bg-[#f6f1e7] object-contain" /> : null
        ))}
      </div>
    </div>
  );
}

function Notes({ order, onChange }: { order: Order; onChange: (order: Order) => void }) {
  return (
    <div className="space-y-6">
      <label>
        <FieldLabel>Special requirements</FieldLabel>
        <textarea className={`${inputClass} min-h-32`} value={order.specialRequirements} onChange={(e) => onChange({ ...order, specialRequirements: e.target.value })} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        {SIGN_OFF.map(([key, label]) => (
          <div key={key} className="grid grid-cols-2 gap-2">
            <label><FieldLabel>{label}</FieldLabel><input className={inputClass} value={order.signOff[key]?.name ?? ""} onChange={(e) => onChange({ ...order, signOff: { ...order.signOff, [key]: { ...order.signOff[key], name: e.target.value, date: order.signOff[key]?.date ?? "" } } })} /></label>
            <label><FieldLabel>Date</FieldLabel><input type="date" className={inputClass} value={order.signOff[key]?.date ?? ""} onChange={(e) => onChange({ ...order, signOff: { ...order.signOff, [key]: { name: order.signOff[key]?.name ?? "", date: e.target.value } } })} /></label>
          </div>
        ))}
      </div>
    </div>
  );
}

function Payment({ order, onChange, balance }: { order: Order; onChange: (order: Order) => void; balance: number | null }) {
  const set = (patch: Partial<Order["payment"]>) => onChange({ ...order, payment: { ...order.payment, ...patch } });
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label><FieldLabel>Price agreed (£)</FieldLabel><input inputMode="decimal" className={inputClass} value={order.payment.price ?? ""} onChange={(e) => set({ price: e.target.value === "" ? null : Number(e.target.value) })} /></label>
      <label><FieldLabel>Deposit (£)</FieldLabel><input inputMode="decimal" className={inputClass} value={order.payment.deposit ?? ""} onChange={(e) => set({ deposit: e.target.value === "" ? null : Number(e.target.value) })} /></label>
      <label>
        <FieldLabel>Paid status</FieldLabel>
        <select className={inputClass} value={order.payment.paidStatus} onChange={(e) => set({ paidStatus: e.target.value as Order["payment"]["paidStatus"] })}>
          <option value="unpaid">Unpaid</option>
          <option value="deposit">Deposit taken</option>
          <option value="paid">Paid</option>
        </select>
      </label>
      <div className="border border-[#BDA055]/30 bg-[#BDA055]/10 p-4">
        <p className="text-[10px] tracking-[0.16em] uppercase text-[#BDA055]">Balance</p>
        <p className="mt-1 font-cinzel text-3xl">{formatMoney(balance)}</p>
      </div>
    </div>
  );
}

function Timeline({ order, onChange }: { order: Order; onChange: (order: Order) => void }) {
  return (
    <ol className="space-y-3 border-l border-[#BDA055]/40 pl-4">
      {order.timeline.map((event) => (
        <li key={event.id}>
          <div className="flex flex-wrap items-center gap-2">
            <StatusChip status={event.status} />
            <input type="date" className={`${inputClass} w-auto`} value={event.at} onChange={(e) => onChange({ ...order, timeline: order.timeline.map((item) => item.id === event.id ? { ...item, at: e.target.value } : item) })} />
          </div>
          <input className={`${inputClass} mt-2`} placeholder="Note" value={event.note} onChange={(e) => onChange({ ...order, timeline: order.timeline.map((item) => item.id === event.id ? { ...item, note: e.target.value } : item) })} />
        </li>
      ))}
      <li>
        <GhostButton onClick={() => onChange(withStatus(order, order.status, ""))}>Add a note on the current status</GhostButton>
      </li>
    </ol>
  );
}

function Factory({ order, onChange }: { order: Order; onChange: (order: Order) => void }) {
  const catalogue = patternAdjustments();
  const add = (id: string) => {
    if (order.patternAdjustments.some((item) => item.id === id)) return;
    onChange({ ...order, patternAdjustments: [...order.patternAdjustments, { id, value: "" }] });
  };
  return (
    <div className="space-y-4">
      <p className="text-sm text-white/50">These pattern notes are for the factory ticket. They stay off the client card.</p>
      {order.patternAdjustments.map((item, index) => {
        const known = catalogue.find((entry) => entry.id === item.id);
        return (
          <label key={`${item.id}-${index}`} className="block">
            <FieldLabel>{known?.field_zh || item.id}{known?.purpose_zh ? ` — ${known.purpose_zh}` : ""}</FieldLabel>
            <select className={inputClass} value={item.value} onChange={(e) => {
              const next = order.patternAdjustments.slice();
              next[index] = { ...item, value: e.target.value };
              onChange({ ...order, patternAdjustments: next });
            }}>
              <option value="">—</option>
              {(known?.options ?? []).map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </label>
        );
      })}
      <select className={inputClass} value="" onChange={(e) => { if (e.target.value) add(e.target.value); }}>
        <option value="">Add a pattern adjustment</option>
        {catalogue.map((entry) => <option key={entry.id} value={entry.id}>{entry.id} {entry.field_zh}</option>)}
      </select>
    </div>
  );
}

void styleList;
