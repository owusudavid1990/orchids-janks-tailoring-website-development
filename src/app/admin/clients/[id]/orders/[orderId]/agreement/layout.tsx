import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Service agreement",
  robots: { index: false, follow: false },
};

export default function AgreementLayout({ children }: { children: React.ReactNode }) {
  return children;
}
