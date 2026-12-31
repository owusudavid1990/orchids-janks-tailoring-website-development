import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Contact JANKS Tailoring | Bespoke Tailor in London",
  description:
    "Get in touch with JANKS Tailoring for bespoke and made-to-measure tailoring in London. We travel to you within London and surrounding areas, or arrange a meeting point, and we deliver every order across the UK.",
  path: "/contact",
});

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Contact", path: "/contact" }])} />
      {children}
    </>
  );
}
