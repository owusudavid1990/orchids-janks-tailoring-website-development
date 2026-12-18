"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Navigation } from "@/components/Navigation";
import { adminFetch } from "@/lib/admin-fetch";
import { agreementDetails, agreementFileUrl, agreementReadiness, orderLabel, type CrmDocument, type Order } from "@/lib/crm/logic";

interface ClientRow {
  first_name?: string;
  last_name?: string | null;
  email?: string | null;
  phone?: string | null;
}

export default function OrderAgreementPage() {
  const params = useParams();
  const clientId = params?.id as string;
  const orderId = params?.orderId as string;
  const [order, setOrder] = useState<Order | null>(null);
  const [client, setClient] = useState<ClientRow | null>(null);
  const [address, setAddress] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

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
  const readiness = order ? agreementReadiness(order) : null;
  const details = order ? agreementDetails(order, {
    name,
    phone: client?.phone ?? null,
    email: client?.email ?? null,
    address,
  }) : [];
  const pdf = agreementFileUrl(clientId, orderId, "pdf");
  const pdfDownload = agreementFileUrl(clientId, orderId, "pdf", true);
  const wordDownload = agreementFileUrl(clientId, orderId, "docx", true);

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

        {order && readiness && !readiness.ready ? (
          <div className="mt-8 border border-amber-400/30 bg-amber-400/10 px-5 py-4">
            <p className="text-sm text-amber-100">{readiness.reason}</p>
            {readiness.missing.length > 0 ? (
              <ul className="mt-4 space-y-1 text-sm text-amber-50/90">
                {readiness.missing.map((item) => (
                  <li key={`${item.group}-${item.part}`}>{item.group} · {item.part}</li>
                ))}
              </ul>
            ) : null}
            {!readiness.measurementsFilled ? (
              <p className="mt-4 text-sm text-white/50">
                {readiness.productionAboutToBegin
                  ? "Fill the missing body measurements on the Measure tab. The PDF and Word file stay closed until then."
                  : "Fill the missing body measurements on the Measure tab, then set the status to Ordered when production is about to begin. The PDF and Word file stay closed until both are done."}
              </p>
            ) : null}
          </div>
        ) : null}

        {order && readiness?.ready ? (
          <div className="mt-8 space-y-8">
            <p className="text-sm text-[#BDA055]">{readiness.reason}</p>
            <div className="flex flex-wrap gap-2">
              <a href={pdf} target="_blank" rel="noopener noreferrer" className={ghostLink}>View PDF</a>
              <a href={pdfDownload} download="JANKS_Service_Agreement_logo.pdf" className={goldLink}>Download PDF</a>
              <a href={wordDownload} download="JANKS_Service_Agreement_logo.docx" className={ghostLink}>Download Word</a>
            </div>
            <dl className="grid gap-4 border border-white/10 bg-white/[0.03] p-5 sm:grid-cols-2">
              {details.map((line) => (
                <div key={line.label}>
                  <dt className="text-[10px] tracking-[0.16em] uppercase text-white/40">{line.label}</dt>
                  <dd className="mt-1 text-sm text-white/85">{line.value}</dd>
                </div>
              ))}
            </dl>
            <p className="text-sm text-white/45">
              The PDF and Word file are the approved agreement. The details above are taken from this order. Nothing is emailed to the customer.
            </p>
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
