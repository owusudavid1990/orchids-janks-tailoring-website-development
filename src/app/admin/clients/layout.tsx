import { redirect } from "next/navigation";
import { adminPageGate } from "@/lib/admin-auth";

/** Every client page is admin-only. Logged-out and non-admin visitors never receive the page. */
export default async function ClientsLayout({ children }: { children: React.ReactNode }) {
  const gate = await adminPageGate();
  if (gate === "unauthenticated") redirect("/?admin=signin");
  if (gate === "forbidden") redirect("/?admin=forbidden");
  if (gate === "unconfigured") redirect("/?admin=unconfigured");
  return children;
}
