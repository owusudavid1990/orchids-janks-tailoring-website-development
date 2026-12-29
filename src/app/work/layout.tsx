import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Our Process: How a Bespoke Suit Is Made | JANKS Tailoring",
  description:
    "From first consultation to final fitting — how JANKS Tailoring builds a bespoke suit or made-to-measure garment, step by step.",
  path: "/work",
});

export default function WorkLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Work", path: "/work" }])} />
      {children}
    </>
  );
}
