import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Book a Bespoke Tailoring Consultation in London | JANKS",
  description: "Book a bespoke or made-to-measure consultation with JANKS Tailoring in London. We travel to you or arrange a meeting point.",
  alternates: { canonical: "https://jankstailoring.com/book" },
};

export default function BookLayout({ children }: { children: React.ReactNode }) {
  return children;
}
