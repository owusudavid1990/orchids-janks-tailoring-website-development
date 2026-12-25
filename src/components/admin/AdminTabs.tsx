"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/admin", label: "All records", exact: true },
  { href: "/admin/bookings", label: "Bookings", exact: false },
  { href: "/admin/clients", label: "Clients", exact: false },
  { href: "/admin/agreement", label: "Agreement", exact: false },
];

export function AdminTabs() {
  const pathname = usePathname();
  return (
    <div className="mb-10 flex items-center gap-1 overflow-x-auto border-b border-white/10">
      {TABS.map((tab) => {
        const active = tab.exact ? pathname === tab.href : pathname?.startsWith(tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`whitespace-nowrap px-4 py-3 text-[11px] tracking-[0.15em] uppercase border-b-2 -mb-px transition-colors ${
              active ? "border-gold text-white" : "border-transparent text-white/40 hover:text-white/70"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
