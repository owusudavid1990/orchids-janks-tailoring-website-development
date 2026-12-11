"use client";

import { useParams } from "next/navigation";
import { Navigation } from "@/components/Navigation";
import { TicketView } from "@/components/admin/crm/PrintViews";

export default function TicketPage() {
  const params = useParams();
  return (
    <main className="min-h-screen bg-[#111] text-white">
      <div className="no-print"><Navigation /></div>
      <section className="px-4 pb-16 pt-28">
        <TicketView clientId={params?.id as string} orderId={params?.orderId as string} />
      </section>
    </main>
  );
}
