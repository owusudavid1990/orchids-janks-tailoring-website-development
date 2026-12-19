"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { adminFetch } from "@/lib/admin-fetch";
import { FieldLabel, GhostButton, GoldButton, inputClass } from "@/components/admin/crm/pieces";
import type { CorrespondenceItem } from "@/lib/crm/logic";
import {
  MAIL_ATTACHMENT_ACCEPT,
  MAIL_ATTACHMENT_MAX_COUNT,
  MAIL_ATTACHMENT_MAX_FILE_BYTES,
  MAIL_ATTACHMENT_MAX_TOTAL_BYTES,
  formatMailAttachmentSize,
  validateMailAttachmentMeta,
} from "@/lib/crm/mail-attachments";

interface Thread {
  email: string | null;
  inboxNote: string | null;
  items: CorrespondenceItem[];
}

const DRAFT_PREFIX = "janks-mail-draft:";
const ATTACHMENT_FLAG_PREFIX = "janks-mail-had-attachments:";

/** Files stay in memory for this page session. They are too large for sessionStorage. */
const composeAttachments = new Map<string, File[]>();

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

function readAttachmentFlag(clientId: string): boolean {
  if (typeof window === "undefined") return false;
  return sessionStorage.getItem(`${ATTACHMENT_FLAG_PREFIX}${clientId}`) === "1";
}

function writeAttachmentFlag(clientId: string, hadAttachments: boolean) {
  if (typeof window === "undefined") return;
  const key = `${ATTACHMENT_FLAG_PREFIX}${clientId}`;
  if (!hadAttachments) {
    sessionStorage.removeItem(key);
    return;
  }
  sessionStorage.setItem(key, "1");
}

function fileKey(file: File): string {
  return `${file.name}:${file.size}:${file.lastModified}`;
}

export function Correspondence({ clientId, orderId }: { clientId: string; orderId?: string }) {
  const [thread, setThread] = useState<Thread | null>(null);
  const [loading, setLoading] = useState(true);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [attachments, setAttachments] = useState<File[]>([]);
  const [attachmentNotice, setAttachmentNotice] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState("");
  const [formNotice, setFormNotice] = useState("");
  const [draftClientId, setDraftClientId] = useState<string | null>(null);
  const formNoticeRef = useRef<HTMLParagraphElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
    const kept = composeAttachments.get(clientId) ?? [];
    setAttachments(kept);
    if (kept.length === 0 && readAttachmentFlag(clientId) && (saved.subject || saved.body)) {
      setAttachmentNotice("Choose the attachments again. Files stay with this draft while this page is open, and are not kept after a full reload.");
    } else {
      setAttachmentNotice("");
    }
    setDraftClientId(clientId);
  }, [clientId]);

  useEffect(() => {
    if (draftClientId !== clientId) return;
    writeMailDraft(clientId, subject, body);
  }, [draftClientId, clientId, subject, body]);

  useEffect(() => {
    if (draftClientId !== clientId) return;
    composeAttachments.set(clientId, attachments);
    writeAttachmentFlag(clientId, attachments.length > 0);
  }, [draftClientId, clientId, attachments]);

  useEffect(() => {
    if (formNotice) formNoticeRef.current?.scrollIntoView({ block: "nearest" });
  }, [formNotice]);

  const email = (thread?.email ?? "").trim();
  const canReview = Boolean(email) && subject.trim().length > 0 && body.trim().length > 0 && !sending;
  const attachmentTotal = attachments.reduce((sum, file) => sum + file.size, 0);

  const addFiles = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    const incoming = Array.from(list);
    const seen = new Set(attachments.map(fileKey));
    const next = [...attachments];
    for (const file of incoming) {
      if (seen.has(fileKey(file))) continue;
      seen.add(fileKey(file));
      next.push(file);
    }
    const checked = validateMailAttachmentMeta(next.map((file) => ({ name: file.name, size: file.size, type: file.type })));
    if (!checked.ok) {
      setFormNotice(checked.error);
      setReviewing(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    setAttachments(next);
    setAttachmentNotice("");
    setFormNotice("");
    setReviewing(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeFile = (index: number) => {
    setAttachments((current) => current.filter((_, item) => item !== index));
    setReviewing(false);
    setFormNotice("");
  };

  const send = async () => {
    setSending(true);
    setFormNotice("");
    try {
      const checked = validateMailAttachmentMeta(attachments.map((file) => ({ name: file.name, size: file.size, type: file.type })));
      if (!checked.ok) {
        setFormNotice(checked.error);
        setSending(false);
        return;
      }
      const payload = new FormData();
      payload.set("confirm", "true");
      payload.set("subject", subject);
      payload.set("body", body);
      if (orderId) payload.set("orderId", orderId);
      for (const file of attachments) payload.append("attachments", file, file.name);
      const res = await adminFetch(`/api/admin/crm/clients/${clientId}/correspondence`, {
        method: "POST",
        body: payload,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.sent) {
        setFormNotice(json.error || "This email was not sent.");
        setSending(false);
        return;
      }
      setSubject("");
      setBody("");
      setAttachments([]);
      setAttachmentNotice("");
      setReviewing(false);
      writeMailDraft(clientId, "", "");
      writeAttachmentFlag(clientId, false);
      composeAttachments.delete(clientId);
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
        <div id="client-mail-attachments" className="space-y-3">
          <FieldLabel>Attachments</FieldLabel>
          <p className="text-xs text-white/40">
            Documents, images, and PDFs. Up to {MAIL_ATTACHMENT_MAX_COUNT} files, {formatMailAttachmentSize(MAIL_ATTACHMENT_MAX_TOTAL_BYTES)} in total, and {formatMailAttachmentSize(MAIL_ATTACHMENT_MAX_FILE_BYTES)} for any one file.
            Files stay with this draft while this page is open.
          </p>
          <input
            ref={fileInputRef}
            id="client-mail-attachment-input"
            type="file"
            multiple
            accept={MAIL_ATTACHMENT_ACCEPT}
            className="sr-only"
            onChange={(event) => addFiles(event.target.files)}
          />
          <GhostButton type="button" onClick={() => fileInputRef.current?.click()}>Choose files</GhostButton>
          {attachments.length > 0 ? (
            <ul className="space-y-2">
              {attachments.map((file, index) => (
                <li key={fileKey(file)} className="flex items-center justify-between gap-3 border border-white/10 bg-white/[0.03] px-3 py-2">
                  <span className="min-w-0">
                    <span className="block truncate text-sm text-white/90">{file.name}</span>
                    <span className="block text-xs text-white/40">{formatMailAttachmentSize(file.size)}</span>
                  </span>
                  <button
                    type="button"
                    className="shrink-0 text-[11px] tracking-[0.14em] uppercase text-white/60 hover:text-[#BDA055]"
                    onClick={() => removeFile(index)}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-white/40">No files attached.</p>
          )}
          {attachments.length > 0 ? (
            <p className="text-xs text-white/40">{attachments.length} {attachments.length === 1 ? "file" : "files"} · {formatMailAttachmentSize(attachmentTotal)}</p>
          ) : null}
          {attachmentNotice ? <p className="text-sm text-amber-100">{attachmentNotice}</p> : null}
        </div>
        {!reviewing && formNotice ? <p ref={formNoticeRef} className="text-sm text-amber-100">{formNotice}</p> : null}
        {reviewing ? (
          <div className="border border-[#BDA055]/40 bg-[#BDA055]/10 p-4">
            <p className="text-[10px] tracking-[0.16em] uppercase text-[#BDA055]">Review before sending</p>
            <dl className="mt-3 space-y-2 text-sm">
              <div><dt className="text-white/40">Recipient</dt><dd>{email}</dd></div>
              <div><dt className="text-white/40">Subject</dt><dd>{subject.trim()}</dd></div>
              <div><dt className="text-white/40">Message</dt><dd className="whitespace-pre-wrap">{body.trim()}</dd></div>
              <div>
                <dt className="text-white/40">Attachments</dt>
                <dd>
                  {attachments.length === 0 ? "None" : (
                    <ul className="mt-1 space-y-1">
                      {attachments.map((file) => (
                        <li key={fileKey(file)}>{file.name} · {formatMailAttachmentSize(file.size)}</li>
                      ))}
                    </ul>
                  )}
                </dd>
              </div>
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
