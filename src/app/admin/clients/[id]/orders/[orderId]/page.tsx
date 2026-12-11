"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Navigation } from "@/components/Navigation";
import { OrderEditor } from "@/components/admin/crm/OrderEditor";
import { adminFetch } from "@/lib/admin-fetch";
import { resizeImageFile } from "@/lib/resize-image";
import type { CrmDocument, Order, PhotoMeta } from "@/lib/crm/logic";

interface Photo { id: string; url: string | null; meta: PhotoMeta }

export default function OrderPage() {
  const params = useParams();
  const clientId = params?.id as string;
  const orderId = params?.orderId as string;
  const [order, setOrder] = useState<Order | null>(null);
  const [name, setName] = useState("");
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminFetch(`/api/admin/crm/clients/${clientId}`);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) { setMessage(json.error || "Couldn't open this order."); setLoading(false); return; }
      const doc = json.doc as CrmDocument;
      setName(`${json.client.first_name} ${json.client.last_name ?? ""}`.trim());
      setOrder(doc.orders.find((item) => item.id === orderId) ?? null);
      setPhotos(json.photos ?? []);
      if (!doc.orders.some((item) => item.id === orderId)) setMessage("That order is no longer on this client.");
    } catch (err) {
      setMessage(String(err).includes("NOT_SIGNED_IN") ? "Please sign in with your JANKS account." : "Couldn't open this order.");
    }
    setLoading(false);
  }, [clientId, orderId]);

  useEffect(() => { load(); }, [load]);

  const save = async () => {
    if (!order) return;
    setSaving(true);
    setMessage("");
    try {
      const res = await adminFetch(`/api/admin/crm/clients/${clientId}/orders/${order.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) { setMessage(json.error || "Couldn't save."); return; }
      setOrder(json.order);
      setMessage("Saved.");
    } catch {
      setMessage("Couldn't save — check your connection.");
    } finally {
      setSaving(false);
    }
  };

  const upload = async (file: File, meta: PhotoMeta) => {
    const dataUrl = await resizeImageFile(file);
    const res = await adminFetch(`/api/admin/crm/clients/${clientId}/photos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dataUrl, kind: meta.kind, orderId: meta.orderId, caption: meta.caption }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error || "Upload failed");
    const refreshed = await adminFetch(`/api/admin/crm/clients/${clientId}`);
    const again = await refreshed.json().catch(() => ({}));
    if (again.photos) setPhotos(again.photos);
  };

  return (
    <main className="min-h-screen bg-[#070707] text-white">
      <Navigation />
      <section className="mx-auto max-w-6xl px-4 pb-28 pt-28 sm:px-6 lg:px-10">
        {loading ? <p className="text-sm text-white/40">Opening the order…</p> : order ? (
          <OrderEditor clientId={clientId} clientName={name} order={order} photos={photos} saving={saving} message={message} onChange={setOrder} onSave={save} onUpload={upload} />
        ) : <p className="text-sm text-amber-100">{message || "Order not found."}</p>}
      </section>
    </main>
  );
}
