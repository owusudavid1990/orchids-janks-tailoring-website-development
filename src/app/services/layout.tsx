import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbJsonLd, pageMetadata, serviceJsonLd } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Bespoke & Made-to-Measure Suits London | JANKS Tailoring",
  description:
    "Bespoke suits, made-to-measure garments and kaftans from JANKS Tailoring. Men's tailoring by appointment in London. We travel to you within London and surrounding areas, or arrange a meeting point, and we deliver every order across the UK.",
  path: "/services",
});

export default function ServicesLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Services", path: "/services" },
        ])}
      />
      <JsonLd
        data={serviceJsonLd({
          name: "Bespoke and made-to-measure tailoring",
          description:
            "Bespoke suits, made-to-measure garments and kaftans from JANKS Tailoring in London.",
          path: "/services",
          serviceType: "Made-to-measure suits",
        })}
      />
      {children}
    </>
  );
}
