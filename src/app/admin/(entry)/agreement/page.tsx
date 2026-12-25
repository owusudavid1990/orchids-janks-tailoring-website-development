import type { Metadata } from "next";
import Link from "next/link";
import { Navigation } from "@/components/Navigation";
import { AdminTabs } from "@/components/admin/AdminTabs";

export const metadata: Metadata = {
  title: "Service agreement",
  robots: { index: false, follow: false },
};

export default function AdminAgreementPage() {
  return (
    <main className="min-h-screen bg-[#070707] text-white">
      <Navigation />
      <section className="mx-auto max-w-6xl px-4 pb-24 pt-28 sm:px-6 lg:px-10">
        <span className="mb-3 block text-[11px] tracking-[0.3em] uppercase text-[#BDA055]">Admin</span>
        <h1 className="font-cinzel text-4xl">Service agreement</h1>
        <AdminTabs />
        <div className="border border-white/10 bg-white/[0.03] p-6 sm:p-8">
          <p className="max-w-2xl text-sm leading-relaxed text-white/70">
            The JANKS service agreement is opened on a client order. Choose the client, open the order, then choose Agreement.
            It can be viewed and downloaded at any point in the order, including a draft, before the status is Ordered, and when measurements are not filled. Nothing is emailed to the customer.
          </p>
          <Link
            href="/admin/clients"
            className="mt-6 inline-flex items-center justify-center gap-2 bg-[#BDA055] px-4 py-2.5 text-[11px] tracking-[0.16em] uppercase text-black transition hover:bg-[#D1BC85]"
          >
            Open clients
          </Link>
        </div>
      </section>
    </main>
  );
}
