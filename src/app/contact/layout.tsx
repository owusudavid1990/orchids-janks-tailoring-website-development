import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact JANKS Tailoring | Bespoke Tailor in London",
  description: "Get in touch with JANKS Tailoring for bespoke and made-to-measure tailoring in London. We travel to you or arrange a meeting point.",
  alternates: { canonical: "https://jankstailoring.com/contact" },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
