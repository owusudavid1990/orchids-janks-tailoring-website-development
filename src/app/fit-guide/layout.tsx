import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Made-to-Measure Fit Guide | JANKS Tailoring",
  description:
    "How JANKS Tailoring measures and fits made-to-measure and bespoke suits and shirts in London.",
  path: "/fit-guide",
});

export default function FitGuideLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Fit guide", path: "/fit-guide" },
        ])}
      />
      {children}
    </>
  );
}
