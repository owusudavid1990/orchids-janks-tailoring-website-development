import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Ties, Cufflinks & Pocket Squares | JANKS Tailoring",
  description:
    "Ties, cufflinks, and pocket squares from JANKS Tailoring — ready-to-wear accessories, delivered to you.",
  path: "/category",
});

export default function CategoryLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Accessories", path: "/category" },
        ])}
      />
      {children}
    </>
  );
}
