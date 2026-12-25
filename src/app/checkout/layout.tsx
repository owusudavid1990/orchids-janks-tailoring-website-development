import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Checkout | JANKS Tailoring",
  description: "Review your JANKS Tailoring accessory order before secure checkout.",
  robots: { index: false, follow: false },
};

export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return children;
}
