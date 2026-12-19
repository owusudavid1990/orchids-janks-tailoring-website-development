import nodemailer from "nodemailer";
import type { Reminder } from "@/lib/crm/logic";
import {
  MAIL_ATTACHMENT_MAX_FILE_BYTES,
  MAIL_ATTACHMENT_MAX_TOTAL_BYTES,
  formatMailAttachmentSize,
  mailAttachmentContentType,
  validateMailAttachmentMeta,
} from "@/lib/crm/mail-attachments";
import { customerFooterHtml, customerFooterText } from "@/lib/email-footer";

/**
 * Fitting and delivery reminders go to the atelier only.
 * NOTIFY_EMAIL is the same inbox that already receives new bookings.
 * Nothing here is addressed to a client.
 */
export function crmMailConfigured(): boolean {
  return Boolean(process.env.SMTP_USER && process.env.SMTP_PASS && (process.env.NOTIFY_EMAIL || process.env.SMTP_USER));
}

export async function sendCrmDigest(reminders: Reminder[]): Promise<{ sent: boolean; reason?: string }> {
  if (!crmMailConfigured()) {
    return { sent: false, reason: "SMTP is not configured, so the reminder stays in the admin only." };
  }
  if (reminders.length === 0) return { sent: false, reason: "Nothing due." };

  const to = process.env.NOTIFY_EMAIL || process.env.SMTP_USER;
  const lines = reminders.map((reminder) =>
    `<tr><td style="padding:8px 12px;border-bottom:1px solid #eee;">${escape(reminder.title)}</td><td style="padding:8px 12px;border-bottom:1px solid #eee;">${escape(reminder.clientName)}</td><td style="padding:8px 12px;border-bottom:1px solid #eee;">${escape(reminder.detail)}</td></tr>`
  );

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });

  await transporter.sendMail({
    from: `"JANKS Atelier" <${process.env.SMTP_USER}>`,
    to,
    subject: `JANKS atelier reminders (${reminders.length})`,
    html: `
      <div style="font-family:Georgia,serif;color:#111;max-width:640px;">
        <p style="letter-spacing:0.2em;text-transform:uppercase;font-size:11px;color:#BDA055;">JANKS Tailoring</p>
        <h1 style="font-weight:normal;font-size:22px;">Atelier reminders</h1>
        <p style="color:#555;font-size:14px;">These are for you only. No client has been emailed.</p>
        <table style="width:100%;border-collapse:collapse;font-size:14px;">${lines.join("")}</table>
        <p style="margin-top:24px;font-size:13px;"><a href="https://jankstailoring.com/admin/clients" style="color:#BDA055;">Open the client book</a></p>
      </div>`,
  });
  return { sent: true };
}

function escape(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Names of the settings a client email needs. Values are never returned. */
export function clientMailMissing(): string[] {
  const missing: string[] = [];
  if (!process.env.SMTP_USER) missing.push("SMTP_USER");
  if (!process.env.SMTP_PASS) missing.push("SMTP_PASS");
  return missing;
}

/**
 * The open-client email, with the signature and shop offers after the message.
 * Rendering does not send. The stored letter stays the message the admin wrote.
 */
export function renderClientEmail(body: string): { text: string; html: string } {
  return {
    text: `${body}\n\n${customerFooterText()}`,
    html: `
      <div style="font-family:Georgia,serif;color:#111;max-width:640px;">
        <p style="letter-spacing:0.2em;text-transform:uppercase;font-size:11px;color:#BDA055;">JANKS Tailoring</p>
        <div style="font-size:15px;line-height:1.6;">${escape(body).replace(/\n/g, "<br/>")}</div>
        ${customerFooterHtml("light")}
      </div>`,
  };
}

export interface ClientMailAttachment {
  filename: string;
  contentType: string;
  content: Buffer;
}

export interface ClientMailMessage {
  from: string;
  to: string;
  replyTo: string;
  subject: string;
  text: string;
  html: string;
  attachments: { filename: string; content: Buffer; contentType: string }[];
}

/**
 * The message that would be sent to the open client.
 * Building it does not send. Attachments sit beside the signature and offers.
 */
export function buildClientMailMessage(input: {
  to: string;
  subject: string;
  body: string;
  fromAddress: string;
  replyTo: string;
  attachments?: ClientMailAttachment[];
}): ClientMailMessage {
  const rendered = renderClientEmail(input.body);
  return {
    from: `"JANKS Tailoring" <${input.fromAddress}>`,
    to: input.to,
    replyTo: input.replyTo,
    subject: input.subject,
    text: rendered.text,
    html: rendered.html,
    attachments: (input.attachments ?? []).map((file) => ({
      filename: file.filename,
      content: file.content,
      contentType: file.contentType,
    })),
  };
}

/** Read uploaded files after the shared name, type, and size checks. */
export async function readClientMailAttachments(
  files: File[],
): Promise<{ ok: true; attachments: ClientMailAttachment[] } | { ok: false; error: string }> {
  const checked = validateMailAttachmentMeta(files.map((file) => ({ name: file.name, size: file.size, type: file.type })));
  if (!checked.ok) return checked;

  const attachments: ClientMailAttachment[] = [];
  let total = 0;
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const meta = checked.files[i];
    const content = Buffer.from(await file.arrayBuffer());
    if (content.length !== file.size) {
      return { ok: false, error: `${meta.name} could not be read.` };
    }
    total += content.length;
    if (content.length > MAIL_ATTACHMENT_MAX_FILE_BYTES || total > MAIL_ATTACHMENT_MAX_TOTAL_BYTES) {
      return { ok: false, error: `Attachments together must be ${formatMailAttachmentSize(MAIL_ATTACHMENT_MAX_TOTAL_BYTES)} or less.` };
    }
    attachments.push({
      filename: meta.name,
      contentType: mailAttachmentContentType(meta.name, meta.type),
      content,
    });
  }
  return { ok: true, attachments };
}

/**
 * Send one email to the open client, using the same Gmail path as the contact form.
 * Does nothing when SMTP is not configured.
 */
export async function sendClientEmail(input: {
  to: string;
  subject: string;
  body: string;
  attachments?: ClientMailAttachment[];
}): Promise<{ sent: true } | { sent: false; missing: string[] }> {
  const missing = clientMailMissing();
  if (missing.length > 0) return { sent: false, missing };
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  const fromAddress = process.env.SMTP_USER as string;
  const replyTo = process.env.NOTIFY_EMAIL || fromAddress;
  await transporter.sendMail(buildClientMailMessage({
    to: input.to,
    subject: input.subject,
    body: input.body,
    fromAddress,
    replyTo,
    attachments: input.attachments,
  }));
  return { sent: true };
}
