import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Your account | JANKS Tailoring",
  description: "View your JANKS Tailoring account, orders, and booking details.",
  robots: { index: false, follow: false },
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return children;
}
