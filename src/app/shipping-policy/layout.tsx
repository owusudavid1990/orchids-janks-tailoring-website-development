import type { Metadata } from "next";

const description =
  "JANKS Tailoring shipping policy. Shipping is delivery only. UK delivery is £5.99, with free UK delivery on orders of £50 and over. EU £14.99. Rest of the world £23.99.";

export const metadata: Metadata = {
  title: "Shipping Policy | JANKS Tailoring",
  description,
  alternates: { canonical: "https://jankstailoring.com/shipping-policy" },
  openGraph: {
    title: "Shipping Policy | JANKS Tailoring",
    description,
    url: "https://jankstailoring.com/shipping-policy",
  },
  twitter: {
    title: "Shipping Policy | JANKS Tailoring",
    description,
  },
};

export default function ShippingPolicyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
