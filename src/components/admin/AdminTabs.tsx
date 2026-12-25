"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AdminInstallButton } from "@/components/admin/AdminPwa";

const TABS = [
  { href: "/admin", label: "All records", exact: true },
  { href: "/admin/bookings", label: "Bookings", exact: false },
  { href: "/admin/clients", label: "Clients", exact: false },
  { href: "/admin/agreement", label: "Agreement", exact: false },
];

export function AdminTabs() {
  const pathname = usePathname();
  return (
    <div className="mb-10 flex flex-col gap-2 border-b border-white/10 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-wrap items-center gap-1">
        {TABS.map((tab) => {
          const active = tab.exact ? pathname === tab.href : pathname?.startsWith(tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`whitespace-nowrap px-3 py-3 text-[11px] tracking-[0.15em] uppercase border-b-2 -mb-px transition-colors sm:px-4 ${
                active ? "border-gold text-white" : "border-transparent text-white/40 hover:text-white/70"
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>
      <div className="mb-2 self-end shrink-0">
        <AdminInstallButton />
      </div>
    </div>
  );
}
