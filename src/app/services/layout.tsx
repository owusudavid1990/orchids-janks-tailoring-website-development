import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Bespoke & Made-to-Measure Tailoring in London | JANKS",
  description: "Bespoke suits, made-to-measure garments and kaftans from JANKS Tailoring. By appointment in London: we travel to you or arrange a meeting point.",
  alternates: { canonical: "https://jankstailoring.com/services" },
};

export default function ServicesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
