"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Navigation } from "@/components/Navigation";
import { FieldLabel, GhostButton, GoldButton, inputClass } from "@/components/admin/crm/pieces";
import { adminFetch } from "@/lib/admin-fetch";
import {
  AGREEMENT_FORM_FIELDS,
  agreementDetails,
  agreementFileUrl,
  agreementReadiness,
  agreementSource,
  orderLabel,
  resolveAgreementForm,
  type AgreementForm,
  type CrmDocument,
  type Order,
} from "@/lib/crm/logic";

interface ClientRow {
  first_name?: string;
  last_name?: string | null;
  email?: string | null;
  phone?: string | null;
}

const PARTY_LABELS = new Set(AGREEMENT_FORM_FIELDS.map((field) => field.label));

export default function OrderAgreementPage() {
  const params = useParams();
  const clientId = params?.id as string;
  const orderId = params?.orderId as string;
  const [order, setOrder] = useState<Order | null>(null);
  const [client, setClient] = useState<ClientRow | null>(null);
  const [address, setAddress] = useState("");
  const [fields, setFields] = useState<AgreementForm | null>(null);
  const [synced, setSynced] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminFetch(`/api/admin/crm/clients/${clientId}`);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage(json.error || "Couldn't open this agreement.");
        setLoading(false);
        return;
      }
      const doc = json.doc as CrmDocument;
      const found = doc.orders.find((item) => item.id === orderId) ?? null;
      setClient(json.client ?? null);
      setAddress(doc.address ?? "");
      setOrder(found);
      if (!found) setMessage("That order is no longer on this client.");
    } catch (err) {
      setMessage(String(err).includes("NOT_SIGNED_IN") ? "Please sign in with your JANKS account." : "Couldn't open this agreement.");
    }
    setLoading(false);
  }, [clientId, orderId]);

  useEffect(() => { load(); }, [load]);

  const name = `${client?.first_name ?? ""} ${client?.last_name ?? ""}`.trim();
  const party = {
    name,
    phone: client?.phone ?? null,
    email: client?.email ?? null,
    address,
  };
  const readiness = order ? agreementReadiness(order) : null;
  const source = order ? agreementSource(order, party) : null;
  const saved = order ? resolveAgreementForm(order, party) : null;
  const savedKey = saved ? JSON.stringify(saved) : "";
  if (savedKey !== synced) {
    setSynced(savedKey);
    setFields(savedKey ? JSON.parse(savedKey) as AgreementForm : null);
  }
  const details = order ? agreementDetails(order, party).filter((line) => !PARTY_LABELS.has(line.label)) : [];
  const dirty = Boolean(fields && saved && JSON.stringify(fields) !== JSON.stringify(saved));
  const pdf = order ? agreementFileUrl(clientId, orderId, "pdf", false, order.updatedAt) : "";
  const pdfDownload = order ? agreementFileUrl(clientId, orderId, "pdf", true, order.updatedAt) : "";
  const wordDownload = order ? agreementFileUrl(clientId, orderId, "docx", true, order.updatedAt) : "";

  const setField = (key: keyof AgreementForm, value: string) => {
    setFields((current) => current ? { ...current, [key]: value } : current);
  };

  const save = async (reset = false) => {
    if (!order || !fields) return;
    setSaving(true);
    setMessage("");
    try {
      const res = await adminFetch(`/api/admin/crm/clients/${clientId}/orders/${orderId}/agreement`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(reset ? { reset: true } : { agreement: fields }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage(json.error || "Couldn't save the agreement.");
        return;
      }
      setOrder(json.order);
      setMessage(reset
        ? "Reset to this client and this order. The PDF and Word file use those lines again."
        : "Saved on this order. The PDF and Word file use these lines.");
    } catch {
      setMessage("Couldn't save the agreement.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#070707] text-white">
      <Navigation />
      <section className="mx-auto max-w-6xl px-4 pb-24 pt-28 sm:px-6 lg:px-10">
        <Link href={`/admin/clients/${clientId}/orders/${orderId}`} className="text-[11px] tracking-[0.16em] uppercase text-white/40 hover:text-[#BDA055]">
          Back to order
        </Link>
        <span className="mb-3 mt-6 block text-[11px] tracking-[0.3em] uppercase text-[#BDA055]">Admin</span>
        <h1 className="font-cinzel text-4xl">Service agreement</h1>
        {order ? (
          <p className="mt-2 text-sm text-white/50">
            <Link href={`/admin/clients/${clientId}`} className="hover:text-[#BDA055]">{name || "Client"}</Link>
            <span className="text-white/30"> · </span>
            {orderLabel(order)}
          </p>
        ) : null}

        {loading ? <p className="mt-8 text-sm text-white/40">Opening the agreement…</p> : null}
        {!loading && !order ? <p className="mt-8 text-sm text-amber-100">{message || "Order not found."}</p> : null}

        {order && readiness && fields && source ? (
          <div className="mt-8 space-y-8">
            <p className="text-sm text-[#BDA055]">{readiness.reason}</p>
            <form
              className="space-y-4 border border-white/10 bg-white/[0.03] p-5"
              autoComplete="off"
              onSubmit={(event) => { event.preventDefault(); void save(false); }}
            >
              <div>
                <h2 className="font-cinzel text-xl">Parties</h2>
                <p className="mt-2 text-sm text-white/55">
                  These lines are written into section 01 of the PDF and the Word file. A blank line is left blank. Saving keeps them on this order and does not change the client’s name or email, or the order number. Nothing is emailed.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {AGREEMENT_FORM_FIELDS.map((field) => (
                  <label key={field.key}>
                    <FieldLabel>{field.label}</FieldLabel>
                    <input
                      className={inputClass}
                      value={fields[field.key]}
                      autoComplete="off"
                      onChange={(event) => setField(field.key, event.target.value)}
                    />
                  </label>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                <GoldButton type="submit" disabled={saving || !dirty}>{saving ? "Saving…" : "Save agreement"}</GoldButton>
                <GhostButton type="button" disabled={saving} onClick={() => void save(true)}>Reset to client and order</GhostButton>
              </div>
              {dirty ? <p className="text-sm text-amber-100/90">Save before viewing or downloading, so the file includes this edit.</p> : null}
              {message ? <p className="text-sm text-white/70">{message}</p> : null}
            </form>
            <div className="flex flex-wrap gap-2">
              <a href={pdf} target="_blank" rel="noopener noreferrer" className={ghostLink}>View PDF</a>
              <a href={pdfDownload} download="JANKS_Service_Agreement_logo.pdf" className={goldLink}>Download PDF</a>
              <a href={wordDownload} download="JANKS_Service_Agreement_logo.docx" className={ghostLink}>Download Word</a>
            </div>
            <p className="text-sm text-white/45">
              The other sections of the agreement stay as the approved wording. The lines below are kept on the order and are not printed on the form.
            </p>
            <dl className="grid gap-4 border border-white/10 bg-white/[0.03] p-5 sm:grid-cols-2">
              {details.map((line) => (
                <div key={line.label}>
                  <dt className="text-[10px] tracking-[0.16em] uppercase text-white/40">{line.label}</dt>
                  <dd className="mt-1 text-sm text-white/85">{line.value}</dd>
                </div>
              ))}
            </dl>
            <iframe
              title="JANKS Tailoring service agreement"
              src={pdf}
              className="h-[75vh] w-full border border-white/10 bg-white"
            />
          </div>
        ) : null}
      </section>
    </main>
  );
}

const goldLink = "inline-flex items-center justify-center gap-2 bg-[#BDA055] px-4 py-2.5 text-[11px] tracking-[0.16em] uppercase text-black transition hover:bg-[#D1BC85]";
const ghostLink = "inline-flex items-center justify-center gap-2 border border-white/15 px-4 py-2.5 text-[11px] tracking-[0.16em] uppercase text-white/75 transition hover:border-[#BDA055]/60 hover:text-[#BDA055]";
