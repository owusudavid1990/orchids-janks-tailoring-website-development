"use client";

import { useParams } from "next/navigation";
import { Navigation } from "@/components/Navigation";
import { InvoiceEditor } from "@/components/admin/crm/InvoiceEditor";

export default function OrderInvoicePage() {
  const params = useParams();
  const clientId = params?.id as string;
  const orderId = params?.orderId as string;

  return (
    <main className="min-h-screen bg-[#070707] text-white print:bg-white print:text-black">
      <div className="no-print"><Navigation /></div>
      <section className="mx-auto max-w-6xl px-4 pb-24 pt-28 sm:px-6 lg:px-10 print:max-w-none print:px-0 print:pt-0">
        <InvoiceEditor clientId={clientId} orderId={orderId} />
      </section>
    </main>
  );
}
