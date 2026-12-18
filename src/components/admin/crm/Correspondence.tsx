"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { adminFetch } from "@/lib/admin-fetch";
import { FieldLabel, GhostButton, GoldButton, inputClass } from "@/components/admin/crm/pieces";
import type { CorrespondenceItem } from "@/lib/crm/logic";

interface Thread {
  email: string | null;
  mailConfigured: boolean;
  missing: string[];
  items: CorrespondenceItem[];
}

export function Correspondence({ clientId, orderId }: { clientId: string; orderId?: string }) {
  const [thread, setThread] = useState<Thread | null>(null);
  const [loading, setLoading] = useState(true);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState("");
  const [formNotice, setFormNotice] = useState("");
  const formNoticeRef = useRef<HTMLParagraphElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminFetch(`/api/admin/crm/clients/${clientId}/correspondence`);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice(json.error || "Couldn't open this client's messages.");
        setLoading(false);
        return;
      }
      setThread({
        email: json.email ?? null,
        mailConfigured: Boolean(json.mailConfigured),
        missing: json.missing ?? [],
        items: json.items ?? [],
      });
      setNotice("");
    } catch (err) {
      setNotice(String(err).includes("NOT_SIGNED_IN") ? "Please sign in with your JANKS account." : "Couldn't open this client's messages.");
    }
    setLoading(false);
  }, [clientId]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (formNotice) formNoticeRef.current?.scrollIntoView({ block: "center" });
  }, [formNotice]);

  const email = (thread?.email ?? "").trim();
  const canReview = Boolean(email) && subject.trim().length > 0 && body.trim().length > 0 && !sending;

  const send = async () => {
    setSending(true);
    setFormNotice("");
    try {
      const res = await adminFetch(`/api/admin/crm/clients/${clientId}/correspondence`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: true, subject, body, orderId: orderId ?? null }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.sent) {
        setFormNotice(json.error || "This email was not sent.");
        setSending(false);
        return;
      }
      setSubject("");
      setBody("");
      setReviewing(false);
      setFormNotice(`Sent to ${json.to}.`);
      await load();
    } catch {
      setNotice("This email was not sent.");
    }
    setSending(false);
  };

  return (
    <div className="space-y-8 pb-16">
      <div>
        <p className="text-[10px] tracking-[0.18em] uppercase text-[#BDA055]">This client only</p>
        <h2 className="mt-1 font-cinzel text-2xl">Emails and messages</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/50">
          Booking enquiries stored for this client are listed here, with any email you send from this page.
          Messages from the public contact form are delivered to the atelier inbox and are not stored on the client.
        </p>
      </div>

      {thread && !thread.mailConfigured ? (
        <p className="border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
          Mail is not configured, so a send from here cannot be delivered yet. {thread.missing.join(" and ") || "SMTP_USER and SMTP_PASS"} need to be set in the hosting environment.
        </p>
      ) : null}
      {notice ? <p className="text-sm text-[#BDA055]">{notice}</p> : null}

      {loading ? <p className="text-sm text-white/40">Opening messages…</p> : null}
      {!loading && thread && thread.items.length === 0 ? (
        <p className="border border-dashed border-[#BDA055]/30 px-4 py-8 text-sm text-white/50">No emails or booking messages are stored for this client yet.</p>
      ) : null}
      {thread && thread.items.length > 0 ? (
        <ol className="space-y-3">
          {thread.items.map((item) => (
            <li key={item.id} className="border border-white/10 bg-white/[0.03] p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="border border-[#BDA055]/40 px-2 py-0.5 text-[10px] tracking-[0.14em] uppercase text-[#BDA055]">
                  {item.kind === "booking" ? "Booking" : "Sent"}
                </span>
                <span className="text-xs text-white/40">{formatWhen(item.at)}</span>
              </div>
              <p className="mt-3 font-cinzel text-lg">{item.subject}</p>
              <p className="mt-1 text-xs text-white/45">From {item.from} · To {item.to}</p>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-white/80">{item.body}</p>
            </li>
          ))}
        </ol>
      ) : null}

      <form
        className="space-y-4 border border-white/10 p-4 sm:p-6"
        onSubmit={(event) => {
          event.preventDefault();
          if (canReview) setReviewing(true);
        }}
      >
        <h3 className="font-cinzel text-xl">Write an email</h3>
        <label className="block">
          <FieldLabel>To</FieldLabel>
          <input className={inputClass} value={email || "No email on this client"} readOnly aria-readonly="true" />
        </label>
        {!email ? (
          <p className="text-sm text-amber-100">
            Add an email address on the client profile before sending.
            {orderId ? <> <Link href={`/admin/clients/${clientId}`} className="text-[#BDA055] underline">Open the profile</Link>.</> : null}
          </p>
        ) : (
          <p className="text-xs text-white/40">This address comes from the client record. The email cannot be sent to anyone else from here.</p>
        )}
        <label className="block">
          <FieldLabel>Subject</FieldLabel>
          <input className={inputClass} value={subject} maxLength={200} onChange={(event) => { setSubject(event.target.value); setReviewing(false); }} />
        </label>
        <label className="block">
          <FieldLabel>Message</FieldLabel>
          <textarea className={`${inputClass} min-h-36`} value={body} maxLength={5000} onChange={(event) => { setBody(event.target.value); setReviewing(false); }} />
        </label>
        {!reviewing && formNotice ? <p ref={formNoticeRef} className="text-sm text-amber-100">{formNotice}</p> : null}
        {reviewing ? (
          <div className="border border-[#BDA055]/40 bg-[#BDA055]/10 p-4">
            <p className="text-[10px] tracking-[0.16em] uppercase text-[#BDA055]">Review before sending</p>
            <dl className="mt-3 space-y-2 text-sm">
              <div><dt className="text-white/40">Recipient</dt><dd>{email}</dd></div>
              <div><dt className="text-white/40">Subject</dt><dd>{subject.trim()}</dd></div>
              <div><dt className="text-white/40">Message</dt><dd className="whitespace-pre-wrap">{body.trim()}</dd></div>
            </dl>
            {formNotice ? <p ref={formNoticeRef} className="mt-4 text-sm text-amber-100">{formNotice}</p> : null}
            <div className="mt-4 flex flex-wrap gap-2">
              <GhostButton type="button" onClick={() => { setReviewing(false); setFormNotice(""); }}>Edit</GhostButton>
              <GoldButton type="button" disabled={sending} onClick={send}>{sending ? "Sending…" : "Send email"}</GoldButton>
            </div>
          </div>
        ) : (
          <GoldButton type="submit" disabled={!canReview}>Review email</GoldButton>
        )}
      </form>
    </div>
  );
}

function formatWhen(value: string): string {
  const date = new Date(value.includes("T") ? value : `${value}`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(date);
}
