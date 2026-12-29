import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Return & Refund Policy | JANKS Tailoring",
  description: "How returns, exchanges, and refunds work for JANKS Tailoring's bespoke garments and accessories.",
  path: "/return-policy",
});

export default function ReturnPolicyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
