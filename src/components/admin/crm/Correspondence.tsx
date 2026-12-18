"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { adminFetch } from "@/lib/admin-fetch";
import { FieldLabel, GhostButton, GoldButton, inputClass } from "@/components/admin/crm/pieces";
import type { CorrespondenceItem } from "@/lib/crm/logic";

interface Thread {
  email: string | null;
  inboxNote: string | null;
  items: CorrespondenceItem[];
}

const DRAFT_PREFIX = "janks-mail-draft:";

function readMailDraft(clientId: string): { subject: string; body: string } {
  if (typeof window === "undefined") return { subject: "", body: "" };
  try {
    const raw = sessionStorage.getItem(`${DRAFT_PREFIX}${clientId}`);
    if (!raw) return { subject: "", body: "" };
    const parsed = JSON.parse(raw) as { subject?: unknown; body?: unknown };
    return {
      subject: typeof parsed.subject === "string" ? parsed.subject.slice(0, 200) : "",
      body: typeof parsed.body === "string" ? parsed.body.slice(0, 5000) : "",
    };
  } catch {
    return { subject: "", body: "" };
  }
}

function writeMailDraft(clientId: string, subject: string, body: string) {
  if (typeof window === "undefined") return;
  const key = `${DRAFT_PREFIX}${clientId}`;
  if (!subject && !body) {
    sessionStorage.removeItem(key);
    return;
  }
  sessionStorage.setItem(key, JSON.stringify({ subject, body }));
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
  const [draftClientId, setDraftClientId] = useState<string | null>(null);
  const formNoticeRef = useRef<HTMLParagraphElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminFetch(`/api/admin/crm/clients/${clientId}/correspondence`, { cache: "no-store" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice(json.error || "Couldn't open this client's messages.");
        setLoading(false);
        return;
      }
      setThread({
        email: json.email ?? null,
        inboxNote: json.inbox?.note ?? null,
        items: json.items ?? [],
      });
      setNotice("");
    } catch (err) {
      setNotice(String(err).includes("NOT_SIGNED_IN") ? "Please sign in with your JANKS account." : "Couldn't open this client's messages.");
    }
    setLoading(false);
  }, [clientId]);

  useEffect(() => { load(); }, [load]);

  // Restore this client's draft after a remount. A thread refresh must not
  // pass through here: that was wiping the subject and message on the live
  // admin when the mailbox response arrived.
  useEffect(() => {
    const saved = readMailDraft(clientId);
    setSubject((current) => current || saved.subject);
    setBody((current) => current || saved.body);
    setDraftClientId(clientId);
  }, [clientId]);

  useEffect(() => {
    if (draftClientId !== clientId) return;
    writeMailDraft(clientId, subject, body);
  }, [draftClientId, clientId, subject, body]);

  useEffect(() => {
    if (formNotice) formNoticeRef.current?.scrollIntoView({ block: "nearest" });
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
      writeMailDraft(clientId, "", "");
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
          Only this client’s address is shown: booking enquiries, contact-form messages saved on their record, and emails in the JANKS mailbox to or from them.
        </p>
      </div>

      <form
        id="client-mail-form"
        className="space-y-4 border border-white/10 p-4 sm:p-6"
        autoComplete="off"
        onSubmit={(event) => {
          event.preventDefault();
          if (canReview) setReviewing(true);
        }}
      >
        <h3 className="font-cinzel text-xl">Write an email</h3>
        <label className="block">
          <FieldLabel>To</FieldLabel>
          <input className={inputClass} value={email || (loading ? "Opening this client's address…" : "No email on this client")} readOnly aria-readonly="true" autoComplete="off" />
        </label>
        {!loading && !email ? (
          <p className="text-sm text-amber-100">
            Add an email address on the client profile before sending.
            {orderId ? <> <Link href={`/admin/clients/${clientId}`} className="text-[#BDA055] underline">Open the profile</Link>.</> : null}
          </p>
        ) : email ? (
          <p className="text-xs text-white/40">This address comes from the client record. The email cannot be sent to anyone else from here.</p>
        ) : null}
        <label className="block">
          <FieldLabel>Subject</FieldLabel>
          <input
            id="client-mail-subject"
            className={inputClass}
            value={subject}
            maxLength={200}
            autoComplete="off"
            name="janks-client-mail-subject"
            onChange={(event) => { setSubject(event.target.value); setReviewing(false); }}
          />
        </label>
        <label className="block">
          <FieldLabel>Message</FieldLabel>
          <textarea
            id="client-mail-message"
            className={`${inputClass} min-h-36`}
            value={body}
            maxLength={5000}
            autoComplete="off"
            name="janks-client-mail-body"
            onChange={(event) => { setBody(event.target.value); setReviewing(false); }}
          />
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

      {thread?.inboxNote ? (
        <p className="border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-white/70">{thread.inboxNote}</p>
      ) : null}
      {notice ? <p className="text-sm text-[#BDA055]">{notice}</p> : null}

      {loading && !thread ? <p className="text-sm text-white/40">Opening messages…</p> : null}
      {!loading && thread && thread.items.length === 0 ? (
        <p className="border border-dashed border-[#BDA055]/30 px-4 py-8 text-sm text-white/50">No emails or messages with this client are listed yet.</p>
      ) : null}
      {thread && thread.items.length > 0 ? (
        <ol className="space-y-3" style={{ overflowAnchor: "none" }}>
          {thread.items.map((item) => (
            <li key={item.id} className="border border-white/10 bg-white/[0.03] p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="border border-[#BDA055]/40 px-2 py-0.5 text-[10px] tracking-[0.14em] uppercase text-[#BDA055]">
                  {itemLabel(item)}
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
    </div>
  );
}

function itemLabel(item: CorrespondenceItem): string {
  if (item.source === "booking") return "Booking";
  if (item.source === "contact") return "Contact form";
  if (item.direction === "in") return "Received";
  if (item.direction === "out") return "Sent";
  return "In mailbox";
}

function formatWhen(value: string): string {
  const date = new Date(value.includes("T") ? value : `${value}`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(date);
}
