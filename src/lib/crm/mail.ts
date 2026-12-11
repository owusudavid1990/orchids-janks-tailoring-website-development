import nodemailer from "nodemailer";
import type { Reminder } from "@/lib/crm/logic";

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
        <p style="letter-spacing:0.2em;text-transform:uppercase;font-size:11px;color:#C9A962;">JANKS Tailoring</p>
        <h1 style="font-weight:normal;font-size:22px;">Atelier reminders</h1>
        <p style="color:#555;font-size:14px;">These are for you only. No client has been emailed.</p>
        <table style="width:100%;border-collapse:collapse;font-size:14px;">${lines.join("")}</table>
        <p style="margin-top:24px;font-size:13px;"><a href="https://jankstailoring.com/admin/clients" style="color:#C9A962;">Open the client book</a></p>
      </div>`,
  });
  return { sent: true };
}

function escape(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
