"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { FieldLabel, GhostButton, GoldButton, inputClass } from "@/components/admin/crm/pieces";
import { adminFetch } from "@/lib/admin-fetch";
import {
  emptyInvoiceLine,
  formatInvoiceMoney,
  invoiceBalance,
  invoiceFileUrl,
  invoiceLineAmount,
  invoicePdfFilename,
  invoiceTotal,
  JANKS_INVOICE_LOGO,
  resolveInvoiceForm,
  type InvoiceParty,
} from "@/lib/crm/invoice";
import { orderLabel, type InvoiceForm, type InvoiceLineItem, type Order } from "@/lib/crm/logic";

interface ClientRow {
  first_name?: string;
  last_name?: string | null;
  email?: string | null;
  phone?: string | null;
}

const PARTY_FIELDS: { key: keyof InvoiceForm; label: string }[] = [
  { key: "invoiceNumber", label: "Invoice number" },
  { key: "date", label: "Date" },
  { key: "customerName", label: "Client name" },
  { key: "phone", label: "Client phone" },
  { key: "email", label: "Client email" },
  { key: "orderReference", label: "Order reference" },
];

const BUSINESS_FIELDS: { key: keyof InvoiceForm; label: string }[] = [
  { key: "businessName", label: "Business name" },
  { key: "companyNumber", label: "Company number" },
  { key: "registeredOffice", label: "Registered office" },
  { key: "businessEmail", label: "Business email" },
  { key: "businessPhone", label: "Business phone" },
  { key: "vatNumber", label: "VAT number" },
];

const BANK_FIELDS: { key: keyof InvoiceForm; label: string }[] = [
  { key: "accountName", label: "Account name" },
  { key: "accountNumber", label: "Account number" },
  { key: "sortCode", label: "Sort code" },
  { key: "bankAddress", label: "Bank address" },
  { key: "bankName", label: "Bank" },
];

export function InvoiceEditor({
  clientId,
  orderId,
  embedded = false,
}: {
  clientId: string;
  orderId: string;
  embedded?: boolean;
}) {
  const [order, setOrder] = useState<Order | null>(null);
  const [client, setClient] = useState<ClientRow | null>(null);
  const [fields, setFields] = useState<InvoiceForm | null>(null);
  const [synced, setSynced] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminFetch(`/api/admin/crm/clients/${clientId}/orders/${orderId}/invoice`);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage(json.error || "Couldn't open this invoice.");
        setLoading(false);
        return;
      }
      const found = (json.order as Order | undefined) ?? null;
      setClient(json.client ?? null);
      setOrder(found);
      if (!found) setMessage("That order is no longer on this client.");
    } catch (err) {
      setMessage(String(err).includes("NOT_SIGNED_IN") ? "Please sign in with your JANKS account." : "Couldn't open this invoice.");
    }
    setLoading(false);
  }, [clientId, orderId]);

  useEffect(() => { load(); }, [load]);

  const name = `${client?.first_name ?? ""} ${client?.last_name ?? ""}`.trim();
  const party: InvoiceParty = {
    name,
    phone: client?.phone ?? null,
    email: client?.email ?? null,
  };
  const saved = order ? resolveInvoiceForm(order, party) : null;
  const savedKey = saved ? JSON.stringify(saved) : "";
  useEffect(() => {
    if (savedKey === synced) return;
    setSynced(savedKey);
    setFields(savedKey ? JSON.parse(savedKey) as InvoiceForm : null);
  }, [savedKey, synced]);

  const dirty = Boolean(fields && saved && JSON.stringify(fields) !== JSON.stringify(saved));
  const total = fields ? invoiceTotal(fields.lineItems) : 0;
  const balance = fields ? invoiceBalance(total, fields.amountPaid) : 0;
  const pdf = order ? invoiceFileUrl(clientId, orderId, false, order.updatedAt) : "";
  const pdfDownload = order ? invoiceFileUrl(clientId, orderId, true, order.updatedAt) : "";
  const filename = fields ? invoicePdfFilename(fields) : "JANKS_Invoice.pdf";

  const setField = (key: keyof InvoiceForm, value: string) => {
    setFields((current) => current ? { ...current, [key]: value } : current);
  };

  const setLine = (id: string, patch: Partial<InvoiceLineItem>) => {
    setFields((current) => current ? {
      ...current,
      lineItems: current.lineItems.map((item) => item.id === id ? { ...item, ...patch } : item),
    } : current);
  };

  const save = async (reset = false) => {
    if (!order || !fields) return;
    setSaving(true);
    setMessage("");
    try {
      const res = await adminFetch(`/api/admin/crm/clients/${clientId}/orders/${orderId}/invoice`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(reset ? { reset: true } : { invoice: sanitizeInvoice(fields) }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage(json.error || "Couldn't save the invoice.");
        return;
      }
      setOrder(json.order);
      setMessage(reset
        ? "Reset to this client and this order. The invoice is no longer saved on the order."
        : "Saved on this order. The client profile and the order payment are unchanged.");
    } catch {
      setMessage("Couldn't save the invoice.");
    } finally {
      setSaving(false);
    }
  };

  const printInvoice = () => window.print();

  return (
    <div className={embedded ? "" : ""}>
      {embedded ? null : (
        <>
          <Link href={`/admin/clients/${clientId}/orders/${orderId}`} className="text-[11px] tracking-[0.16em] uppercase text-white/40 hover:text-[#BDA055]">
            Back to order
          </Link>
          <span className="mb-3 mt-6 block text-[11px] tracking-[0.3em] uppercase text-[#BDA055]">Admin</span>
          <h1 className="font-cinzel text-4xl">Invoice</h1>
        </>
      )}
      {order ? (
        <p className={`${embedded ? "" : "mt-2"} text-sm text-white/50`}>
          <Link href={`/admin/clients/${clientId}`} className="hover:text-[#BDA055]">{name || "Client"}</Link>
          <span className="text-white/30"> · </span>
          {orderLabel(order)}
        </p>
      ) : null}

      {loading ? <p className="mt-8 text-sm text-white/40">Opening the invoice…</p> : null}
      {!loading && !order ? <p className="mt-8 text-sm text-amber-100">{message || "Order not found."}</p> : null}

      {order && fields ? (
        <div className="mt-8 space-y-8">
          <form
            className="no-print space-y-6 border border-white/10 bg-white/[0.03] p-5"
            autoComplete="off"
            onSubmit={(event) => { event.preventDefault(); void save(false); }}
          >
            <div>
              <h2 className="font-cinzel text-xl">Client and order</h2>
              <p className="mt-2 text-sm text-white/55">
                The invoice number is assigned automatically when this invoice is opened. The order reference comes from the order. Saving keeps these lines on this invoice and does not change the client’s name, email, or phone, or the order number. Nothing is emailed.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {PARTY_FIELDS.map((field) => (
                <label key={field.key}>
                  <FieldLabel>{field.label}</FieldLabel>
                  <input
                    className={inputClass}
                    value={String(fields[field.key] ?? "")}
                    autoComplete="off"
                    onChange={(event) => setField(field.key, event.target.value)}
                  />
                </label>
              ))}
            </div>

            <div>
              <h2 className="font-cinzel text-xl">JANKS details</h2>
              <p className="mt-2 text-sm text-white/55">
                Name, company number, registered office, email, and phone come from the details already published on the site. The VAT number is not stored, so that line starts blank. Edits stay on this invoice.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {BUSINESS_FIELDS.map((field) => (
                <label key={field.key} className={field.key === "registeredOffice" ? "sm:col-span-2" : ""}>
                  <FieldLabel>{field.label}</FieldLabel>
                  <input
                    className={inputClass}
                    value={String(fields[field.key] ?? "")}
                    autoComplete="off"
                    onChange={(event) => setField(field.key, event.target.value)}
                  />
                </label>
              ))}
            </div>

            <div>
              <h2 className="font-cinzel text-xl">Line items</h2>
              <p className="mt-2 text-sm text-white/55">Amounts are in pounds sterling. Prices are not filled in from the order.</p>
            </div>
            <div className="space-y-3">
              {fields.lineItems.map((item, index) => (
                <div key={item.id} className="grid gap-3 border border-white/10 p-3 sm:grid-cols-[1fr_5.5rem_7.5rem_7.5rem_auto]">
                  <label>
                    <FieldLabel>Description</FieldLabel>
                    <input className={inputClass} value={item.description} autoComplete="off" onChange={(event) => setLine(item.id, { description: event.target.value })} />
                  </label>
                  <label>
                    <FieldLabel>Quantity</FieldLabel>
                    <input className={inputClass} inputMode="decimal" value={String(item.quantity)} autoComplete="off" onChange={(event) => setLine(item.id, { quantity: Number(event.target.value) || 0 })} />
                  </label>
                  <label>
                    <FieldLabel>Unit price £</FieldLabel>
                    <input className={inputClass} inputMode="decimal" value={item.unitPrice == null ? "" : String(item.unitPrice)} autoComplete="off" onChange={(event) => setLine(item.id, { unitPrice: event.target.value === "" ? null : Number(event.target.value) })} />
                  </label>
                  <div>
                    <FieldLabel>Amount</FieldLabel>
                    <p className="px-1 py-2.5 text-sm text-white/80">{formatInvoiceMoney(invoiceLineAmount(item))}</p>
                  </div>
                  <div className="flex items-end">
                    <GhostButton
                      type="button"
                      disabled={fields.lineItems.length === 1}
                      onClick={() => setFields({ ...fields, lineItems: fields.lineItems.filter((line) => line.id !== item.id) })}
                    >
                      Remove
                    </GhostButton>
                  </div>
                  <span className="sr-only">Line {index + 1}</span>
                </div>
              ))}
            </div>
            <GhostButton type="button" onClick={() => setFields({ ...fields, lineItems: [...fields.lineItems, emptyInvoiceLine()] })}>Add line</GhostButton>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <FieldLabel>Total</FieldLabel>
                <p className="font-cinzel text-2xl text-[#BDA055]">{formatInvoiceMoney(total)}</p>
              </div>
              <label>
                <FieldLabel>Deposit or amount paid £</FieldLabel>
                <input
                  className={inputClass}
                  inputMode="decimal"
                  value={fields.amountPaid == null ? "" : String(fields.amountPaid)}
                  autoComplete="off"
                  onChange={(event) => setFields({ ...fields, amountPaid: event.target.value === "" ? null : Number(event.target.value) })}
                />
              </label>
              <div>
                <FieldLabel>Balance due</FieldLabel>
                <p className="font-cinzel text-2xl text-white">{formatInvoiceMoney(balance)}</p>
              </div>
            </div>

            <label>
              <FieldLabel>Notes</FieldLabel>
              <textarea
                className={`${inputClass} min-h-24`}
                value={fields.notes}
                autoComplete="off"
                onChange={(event) => setField("notes", event.target.value)}
              />
            </label>

            <div>
              <h2 className="font-cinzel text-xl">Payment details</h2>
              <p className="mt-2 text-sm text-white/55">
                A new invoice starts with the JANKS account name, account number, sort code, and bank address. These lines can be edited on this invoice. Saving keeps them on this order only.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {BANK_FIELDS.map((field) => (
                <label key={field.key} className={field.key === "bankAddress" ? "sm:col-span-2" : ""}>
                  <FieldLabel>{field.label}</FieldLabel>
                  <input
                    className={inputClass}
                    value={String(fields[field.key] ?? "")}
                    autoComplete="off"
                    onChange={(event) => setField(field.key, event.target.value)}
                  />
                </label>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              <GoldButton type="submit" disabled={saving || !dirty}>{saving ? "Saving…" : "Save invoice"}</GoldButton>
              <GhostButton type="button" disabled={saving} onClick={() => void save(true)}>Reset to client and order</GhostButton>
            </div>
            {dirty ? <p className="text-sm text-amber-100/90">Save before printing or downloading, so the file includes this edit.</p> : null}
            {message ? <p className="text-sm text-white/70">{message}</p> : null}
          </form>

          <div className="no-print flex flex-wrap gap-2">
            <GhostButton type="button" onClick={printInvoice}>Print</GhostButton>
            <a href={pdfDownload} download={filename} className={goldLink}>Save as PDF</a>
            <a href={pdf} target="_blank" rel="noopener noreferrer" className={ghostLink}>View PDF</a>
            {embedded ? (
              <Link href={`/admin/clients/${clientId}/orders/${orderId}/invoice`} className={ghostLink}>Open invoice page</Link>
            ) : null}
          </div>

          <InvoicePaper form={fields} example={order.isExample} />
          <style>{`@media print { .no-print, nav, header { display: none !important } body { background: white } main { background: white !important } }`}</style>
        </div>
      ) : null}
    </div>
  );
}

export function InvoicePaper({ form, example }: { form: InvoiceForm; example?: boolean }) {
  const total = invoiceTotal(form.lineItems);
  const balance = invoiceBalance(total, form.amountPaid);
  const business = useMemo(() => [
    form.businessName,
    form.companyNumber ? `Company No. ${form.companyNumber}` : "",
    form.registeredOffice,
    form.businessEmail,
    form.businessPhone,
    form.vatNumber ? `VAT ${form.vatNumber}` : "",
  ].filter(Boolean), [form]);
  const bank = [
    form.accountName ? `Account name: ${form.accountName}` : "",
    form.accountNumber ? `Account number: ${form.accountNumber}` : "",
    form.sortCode ? `Sort code: ${form.sortCode}` : "",
    form.bankAddress ? `Bank address: ${form.bankAddress}` : "",
    form.bankName,
  ].filter(Boolean);

  return (
    <article className="invoice-paper mx-auto max-w-3xl bg-white px-6 py-8 pb-24 text-black print:max-w-none print:px-0 print:pb-8">
      <header className="border-b border-[#BDA055] pb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <img src={JANKS_INVOICE_LOGO} alt="JANKS Tailoring" className="h-16 w-auto max-w-[11rem] object-contain object-left" />
          {example ? <p className="text-xs tracking-[0.14em] uppercase text-[#8a7040]">Example — not a real client</p> : null}
        </div>
        <h2 className="mt-4 font-cinzel text-3xl">Invoice</h2>
        <p className="text-sm text-black/60">{form.invoiceNumber || "No invoice number"} · {form.date || "No date"}</p>
      </header>
      <section className="mt-6 grid gap-6 sm:grid-cols-2">
        <div>
          <p className="text-[10px] tracking-[0.16em] uppercase text-black/40">From</p>
          {business.map((line) => <p key={line} className="text-sm">{line}</p>)}
        </div>
        <div>
          <p className="text-[10px] tracking-[0.16em] uppercase text-black/40">Bill to</p>
          <p className="text-sm">{form.customerName || "—"}</p>
          {form.email ? <p className="text-sm">{form.email}</p> : null}
          {form.phone ? <p className="text-sm">{form.phone}</p> : null}
          {form.orderReference ? <p className="mt-2 text-sm text-black/60">Order {form.orderReference}</p> : null}
        </div>
      </section>
      <table className="mt-8 w-full text-left text-sm">
        <thead>
          <tr className="border-b border-black/15 text-[10px] tracking-[0.14em] uppercase text-black/45">
            <th className="py-2 font-normal">Description</th>
            <th className="whitespace-nowrap py-2 font-normal">Qty</th>
            <th className="whitespace-nowrap py-2 font-normal">Unit price</th>
            <th className="whitespace-nowrap py-2 text-right font-normal">Amount</th>
          </tr>
        </thead>
        <tbody>
          {form.lineItems.map((item) => (
            <tr key={item.id} className="border-b border-black/5">
              <td className="py-2 pr-3">{item.description || "—"}</td>
              <td className="py-2">{item.quantity}</td>
              <td className="py-2">{formatInvoiceMoney(item.unitPrice)}</td>
              <td className="py-2 text-right">{formatInvoiceMoney(invoiceLineAmount(item))}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="mt-6 ml-auto max-w-xs space-y-2 text-sm">
        <div className="flex justify-between gap-6"><dt>Total</dt><dd>{formatInvoiceMoney(total)}</dd></div>
        <div className="flex justify-between gap-6"><dt>Amount paid</dt><dd>{formatInvoiceMoney(form.amountPaid)}</dd></div>
        <div className="flex justify-between gap-6 border-t border-black/15 pt-2 font-medium"><dt>Balance due</dt><dd>{formatInvoiceMoney(balance)}</dd></div>
      </dl>
      {form.notes ? (
        <section className="mt-8">
          <p className="text-[10px] tracking-[0.16em] uppercase text-black/40">Notes</p>
          <p className="mt-2 whitespace-pre-wrap text-sm">{form.notes}</p>
        </section>
      ) : null}
      {bank.length ? (
        <section className="mt-8">
          <p className="text-[10px] tracking-[0.16em] uppercase text-black/40">Payment details</p>
          {bank.map((line) => <p key={line} className="text-sm">{line}</p>)}
        </section>
      ) : null}
    </article>
  );
}

function sanitizeInvoice(form: InvoiceForm): InvoiceForm {
  return {
    ...form,
    lineItems: form.lineItems.map((item) => ({
      ...item,
      quantity: Number.isFinite(item.quantity) ? item.quantity : 0,
      unitPrice: item.unitPrice == null || Number.isNaN(item.unitPrice) ? null : item.unitPrice,
    })),
    amountPaid: form.amountPaid == null || Number.isNaN(form.amountPaid) ? null : form.amountPaid,
  };
}

const goldLink = "inline-flex items-center justify-center gap-2 bg-[#BDA055] px-4 py-2.5 text-[11px] tracking-[0.16em] uppercase text-black transition hover:bg-[#D1BC85]";
const ghostLink = "inline-flex items-center justify-center gap-2 border border-white/15 px-4 py-2.5 text-[11px] tracking-[0.16em] uppercase text-white/75 transition hover:border-[#BDA055]/60 hover:text-[#BDA055]";
