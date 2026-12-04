import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Ties, Cufflinks & Pocket Squares | JANKS Tailoring",
  description: "Ties, cufflinks, and pocket squares from JANKS Tailoring — ready-to-wear accessories, delivered to you.",
  alternates: { canonical: "https://jankstailoring.com/category" },
};

export default function CategoryLayout({ children }: { children: React.ReactNode }) {
  return children;
}
