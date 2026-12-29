import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Terms of Service | JANKS Tailoring",
  description:
    "The terms governing use of the JANKS Tailoring website and our bespoke tailoring, made-to-measure, and retail services.",
  path: "/terms-of-service",
});

export default function TermsOfServiceLayout({ children }: { children: React.ReactNode }) {
  return children;
}
