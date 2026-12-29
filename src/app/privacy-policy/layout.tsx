import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Privacy & Data Policy | JANKS Tailoring",
  description:
    "How JANKS Tailoring collects, uses, and protects your personal data, in accordance with UK GDPR and the Data Protection Act 2018.",
  path: "/privacy-policy",
});

export default function PrivacyPolicyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
