import { redirect } from "next/navigation";
import { adminPageGate } from "@/lib/admin-auth";

/** /admin is admin-only, the same rule as /admin/clients. */
export default async function AdminEntryLayout({ children }: { children: React.ReactNode }) {
  const gate = await adminPageGate();
  if (gate === "unauthenticated") redirect("/?admin=signin");
  if (gate === "forbidden") redirect("/?admin=forbidden");
  if (gate === "unconfigured") redirect("/?admin=unconfigured");
  return children;
}
