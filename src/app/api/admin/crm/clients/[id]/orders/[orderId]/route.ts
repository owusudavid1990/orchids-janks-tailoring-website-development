import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { loadClientBundle, removeOrder, upsertOrder } from "@/lib/crm/repository";
import { duplicateOrder, type Order } from "@/lib/crm/logic";
import { assertOrderReady } from "@/app/api/admin/crm/clients/[id]/orders/route";

interface Params { params: Promise<{ id: string; orderId: string }> }

export async function PUT(req: NextRequest, { params }: Params) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response!;
  const { id, orderId } = await params;
  const body = await req.json().catch(() => null);
  const order = body?.order as Order | undefined;
  if (!order || order.id !== orderId) return NextResponse.json({ error: "Missing order" }, { status: 400 });

  try {
    const bundle = await loadClientBundle(id);
    if (!bundle) return NextResponse.json({ error: "Client not found" }, { status: 404 });
    const name = `${bundle.client.first_name} ${bundle.client.last_name ?? ""}`.trim();
    const problem = assertOrderReady(order, name);
    if (problem) return NextResponse.json({ error: problem }, { status: 400 });
    order.updatedAt = new Date().toISOString();
    await upsertOrder(id, order, auth.email || "admin");
    return NextResponse.json({ order });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response!;
  const { id, orderId } = await params;
  try {
    await removeOrder(id, orderId, auth.email || "admin");
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: Params) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response!;
  const { id, orderId } = await params;
  const body = await req.json().catch(() => ({}));
  if (body?.action !== "duplicate") return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  try {
    const bundle = await loadClientBundle(id);
    if (!bundle) return NextResponse.json({ error: "Client not found" }, { status: 404 });
    const source = bundle.doc.orders.find((order) => order.id === orderId);
    if (!source) return NextResponse.json({ error: "Order not found" }, { status: 404 });
    const copy = duplicateOrder(source);
    copy.isExample = bundle.doc.isExample;
    await upsertOrder(id, copy, auth.email || "admin");
    return NextResponse.json({ order: copy });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
