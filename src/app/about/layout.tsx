import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "About JANKS Tailoring | Bespoke Menswear London",
  description:
    "Meet Kwaku Acheampong and JANKS Tailoring, a private appointment-only tailor in London. We travel to you within London and surrounding areas, or arrange a meeting point, and we deliver every order across the UK.",
  path: "/about",
});

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "About", path: "/about" }])} />
      {children}
    </>
  );
}
