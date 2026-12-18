import { ImapFlow } from "imapflow";
import { simpleParser } from "mailparser";
import { extractAddress, mailboxMessageBody, type MailboxNote } from "@/lib/crm/logic";

export type InboxState = "ready" | "unavailable" | "refused";

export interface InboxRead {
  state: InboxState;
  note?: string;
  messages: MailboxNote[];
}

const UNAVAILABLE = "This server has no mailbox login, so earlier emails with this client are not listed.";
const REFUSED = "The JANKS mailbox could not be opened, so earlier emails with this client are not listed. Inbox reading uses the same mailbox login the site already uses to send mail, and needs IMAP enabled for that mailbox.";

const CLIENT_ADDRESS = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;
const LIMIT = 25;

/**
 * Read messages in the JANKS mailbox that are to or from one client.
 * Uses the mailbox login already used for sending. Nothing is sent.
 */
export async function readClientMailbox(clientEmail: string | null | undefined): Promise<InboxRead> {
  const email = (clientEmail ?? "").trim().toLowerCase();
  if (!CLIENT_ADDRESS.test(email)) return { state: "ready", messages: [] };
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!user || !pass) return { state: "unavailable", note: UNAVAILABLE, messages: [] };

  const client = new ImapFlow({
    host: "imap.gmail.com",
    port: 993,
    secure: true,
    auth: { user, pass },
    logger: false,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 12000,
  });

  try {
    await client.connect();
    const messages = await readBoxes(client, email);
    await client.logout().catch(() => undefined);
    return { state: "ready", messages };
  } catch (err) {
    client.close();
    console.error("[inbox] mailbox read failed:", redact(err));
    return { state: "refused", note: REFUSED, messages: [] };
  }
}

async function readBoxes(client: ImapFlow, email: string): Promise<MailboxNote[]> {
  const all = await readBox(client, "[Gmail]/All Mail", email);
  if (all) return all;
  const inbox = await readBox(client, "INBOX", email);
  const sent = await readBox(client, "[Gmail]/Sent Mail", email);
  return dedupe([...(inbox ?? []), ...(sent ?? [])]);
}

async function readBox(client: ImapFlow, path: string, email: string): Promise<MailboxNote[] | null> {
  let lock: { release: () => void } | undefined;
  try {
    lock = await client.getMailboxLock(path);
  } catch {
    return null;
  }
  try {
    const uids = await client.search({ or: [{ from: email }, { to: email }, { cc: email }] }, { uid: true });
    const recent = (uids || []).slice(-LIMIT);
    if (recent.length === 0) return [];
    const notes: MailboxNote[] = [];
    for await (const message of client.fetch(recent, { source: true, uid: true }, { uid: true })) {
      if (!message.source) continue;
      try {
        const parsed = await simpleParser(message.source);
        const from = parsed.from?.value.map((item) => item.address || "").filter(Boolean) ?? [];
        const to = addressList(parsed.to);
        const cc = addressList(parsed.cc);
        const plain = (parsed.text || "").trim();
        const html = typeof parsed.html === "string" ? parsed.html : "";
        const hasImage = (parsed.attachments ?? []).some((item) => String(item.contentType || "").toLowerCase().startsWith("image/"));
        notes.push({
          id: `mailbox:${parsed.messageId || `${path}:${message.uid}`}`,
          at: (parsed.date ?? new Date()).toISOString(),
          from: from[0] || "",
          to,
          cc,
          subject: parsed.subject || "",
          body: mailboxMessageBody(plain, html, hasImage).slice(0, 4000),
        });
      } catch (err) {
        console.error("[inbox] skipped one message:", redact(err));
      }
    }
    return notes;
  } finally {
    lock.release();
  }
}

function addressList(value: { value: { address?: string }[] } | { value: { address?: string }[] }[] | undefined): string[] {
  if (!value) return [];
  const groups = Array.isArray(value) ? value : [value];
  return groups.flatMap((group) => group.value.map((item) => item.address || "")).filter(Boolean);
}

function dedupe(notes: MailboxNote[]): MailboxNote[] {
  const seen = new Set<string>();
  const kept: MailboxNote[] = [];
  for (const note of notes) {
    const key = note.id || `${extractAddress(note.from)}|${note.subject}|${note.at}`;
    if (seen.has(key)) continue;
    seen.add(key);
    kept.push(note);
  }
  return kept;
}

function redact(err: unknown): string {
  const secret = process.env.SMTP_PASS ?? "";
  let text = err instanceof Error ? err.message : "Mailbox error";
  if (secret) text = text.split(secret).join("[redacted]");
  const user = process.env.SMTP_USER ?? "";
  if (user) text = text.split(user).join("[mailbox]");
  return text.slice(0, 180);
}
