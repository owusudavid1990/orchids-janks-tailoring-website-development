import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { listOverview } from "@/lib/crm/repository";
import { clientMatchesOverview, overviewKpis, type OverviewFilter } from "@/lib/crm/overview";
import { londonToday } from "@/lib/crm/logic";

const FILTERS: OverviewFilter[] = ["all", "upcoming", "balance", "partial", "paid"];

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response!;

  const overview = await listOverview();
  const search = (req.nextUrl.searchParams.get("q") ?? "").trim();
  const filterParam = req.nextUrl.searchParams.get("filter") ?? "all";
  const filter: OverviewFilter = FILTERS.includes(filterParam as OverviewFilter) ? filterParam as OverviewFilter : "all";
  const today = londonToday();
  const clients = overview.clients.filter((client) => clientMatchesOverview(client, search, filter));

  return NextResponse.json({
    clients,
    kpis: overviewKpis(clients, today),
    error: overview.error,
    today,
  });
}
