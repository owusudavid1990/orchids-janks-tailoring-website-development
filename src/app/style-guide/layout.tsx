import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Men's Tailoring Style Guide | JANKS Tailoring",
  description:
    "Men's tailoring style essays from JANKS Tailoring — bespoke suits, made-to-measure shirts, black tie, fabric and colour.",
  path: "/style-guide",
});

export default function StyleGuideLayout({ children }: { children: React.ReactNode }) {
  return children;
}
