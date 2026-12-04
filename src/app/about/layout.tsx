import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About JANKS Tailoring | Bespoke Menswear",
  description: "JANKS Tailoring, a private appointment-only tailor in London. We travel to you or arrange a meeting point.",
  alternates: { canonical: "https://jankstailoring.com/about" },
};

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return children;
}
