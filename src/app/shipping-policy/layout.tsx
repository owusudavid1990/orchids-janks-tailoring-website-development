import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

const description =
  "JANKS Tailoring shipping policy. Shipping is delivery only. UK delivery is £5.99, with free UK delivery on orders of £50 and over. EU £14.99. Rest of the world £23.99.";

export const metadata: Metadata = pageMetadata({
  title: "Shipping Policy | JANKS Tailoring",
  description,
  path: "/shipping-policy",
});

export default function ShippingPolicyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
