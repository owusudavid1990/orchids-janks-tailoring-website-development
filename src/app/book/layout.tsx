import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Book a Made-to-Measure Consultation in London | JANKS Tailoring",
  description:
    "Book a bespoke or made-to-measure consultation with JANKS Tailoring in London. We travel to you within London and surrounding areas, or arrange a meeting point, and we deliver every order across the UK.",
  path: "/book",
});

export default function BookLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Book", path: "/book" }])} />
      {children}
    </>
  );
}
