import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  MAIL_ATTACHMENT_MAX_COUNT,
  MAIL_ATTACHMENT_MAX_TOTAL_BYTES,
  formatMailAttachmentSize,
  mailAttachmentFilename,
  validateMailAttachmentMeta,
} from "./mail-attachments.ts";
import { buildClientMailMessage, readClientMailAttachments, sendClientEmail } from "./mail.ts";

const root = path.join(import.meta.dirname, "../../..");

describe("client mail attachments", () => {
  it("allows documents, images, and PDFs within the size limits", () => {
    const ready = validateMailAttachmentMeta([
      { name: "fitting-notes.pdf", size: 1200, type: "application/pdf" },
      { name: "cloth.jpg", size: 2400, type: "image/jpeg" },
      { name: "measurements.docx", size: 800, type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" },
    ]);
    assert.equal(ready.ok, true);
    if (ready.ok) {
      assert.deepEqual(ready.files.map((file) => file.name), ["fitting-notes.pdf", "cloth.jpg", "measurements.docx"]);
    }
  });

  it("rejects unsafe types, empty files, and totals over 4 MB", () => {
    assert.equal(validateMailAttachmentMeta([{ name: "payload.exe", size: 20, type: "application/x-msdownload" }]).ok, false);
    assert.equal(validateMailAttachmentMeta([{ name: "page.html", size: 20, type: "text/html" }]).ok, false);
    assert.equal(validateMailAttachmentMeta([{ name: "icon.svg", size: 20, type: "image/svg+xml" }]).ok, false);
    assert.equal(validateMailAttachmentMeta([{ name: "notes.pdf", size: 0, type: "application/pdf" }]).ok, false);
    const tooMany = Array.from({ length: MAIL_ATTACHMENT_MAX_COUNT + 1 }, (_, index) => ({
      name: `note-${index}.pdf`,
      size: 10,
      type: "application/pdf",
    }));
    assert.equal(validateMailAttachmentMeta(tooMany).ok, false);
    assert.equal(MAIL_ATTACHMENT_MAX_TOTAL_BYTES, 4 * 1024 * 1024);
    const over = validateMailAttachmentMeta([
      { name: "large.pdf", size: MAIL_ATTACHMENT_MAX_TOTAL_BYTES, type: "application/pdf" },
      { name: "extra.pdf", size: 1, type: "application/pdf" },
    ]);
    assert.equal(over.ok, false);
    if (!over.ok) {
      assert.match(over.error, /4 MB/);
      assert.match(over.error, /or less/);
    }
    const oneTooBig = validateMailAttachmentMeta([
      { name: "huge.pdf", size: 4 * 1024 * 1024 + 1, type: "application/pdf" },
    ]);
    assert.equal(oneTooBig.ok, false);
    if (!oneTooBig.ok) assert.match(oneTooBig.error, /4 MB/);
  });

  it("strips a path from the file name and formats the size", () => {
    assert.equal(mailAttachmentFilename("../../secret/cloth sample.pdf"), "cloth sample.pdf");
    assert.equal(formatMailAttachmentSize(2048), "2.0 KB");
    assert.equal(formatMailAttachmentSize(4 * 1024 * 1024), "4 MB");
  });

  it("reads allowed files and refuses a renamed executable", async () => {
    const pdf = new File([Buffer.from("%PDF-1.4 fixture")], "order.pdf", { type: "application/pdf" });
    const read = await readClientMailAttachments([pdf]);
    assert.equal(read.ok, true);
    if (read.ok) {
      assert.equal(read.attachments[0].filename, "order.pdf");
      assert.equal(read.attachments[0].contentType, "application/pdf");
      assert.equal(read.attachments[0].content.toString(), "%PDF-1.4 fixture");
    }
    const bad = new File([Buffer.from("MZ")], "order.exe", { type: "application/pdf" });
    const refused = await readClientMailAttachments([bad]);
    assert.equal(refused.ok, false);
  });

  it("puts attachments on the client message beside the signature and offers", () => {
    const pdf = Buffer.from("%PDF-1.4 cloth");
    const image = Buffer.from("jpeg-bytes");
    const message = buildClientMailMessage({
      to: "james@example.com",
      subject: "Cloth sample",
      body: "Please see the attached cloth.",
      fromAddress: "jankstailoring@gmail.com",
      replyTo: "jankstailoring@gmail.com",
      attachments: [
        { filename: "cloth.pdf", contentType: "application/pdf", content: pdf },
        { filename: "swatch.jpg", contentType: "image/jpeg", content: image },
      ],
    });
    assert.equal(message.to, "james@example.com");
    assert.equal(message.attachments.length, 2);
    assert.equal(message.attachments[0].filename, "cloth.pdf");
    assert.equal(message.attachments[0].content.equals(pdf), true);
    assert.equal(message.attachments[1].filename, "swatch.jpg");
    assert.match(message.text, /Please see the attached cloth\./);
    assert.match(message.html, /Please see the attached cloth\./);
    assert.match(message.text, /Kwaku Acheampong/);
    assert.match(message.html, /WELCOME15/);
    assert.ok(message.html.indexOf("Please see the attached cloth.") < message.html.indexOf("Kwaku Acheampong"));
  });

  it("does not send when SMTP is not configured, even with attachments", async () => {
    const previousUser = process.env.SMTP_USER;
    const previousPass = process.env.SMTP_PASS;
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASS;
    try {
      const result = await sendClientEmail({
        to: "james@example.com",
        subject: "Cloth",
        body: "Attached.",
        attachments: [{ filename: "cloth.pdf", contentType: "application/pdf", content: Buffer.from("%PDF") }],
      });
      assert.equal(result.sent, false);
    } finally {
      if (previousUser === undefined) delete process.env.SMTP_USER;
      else process.env.SMTP_USER = previousUser;
      if (previousPass === undefined) delete process.env.SMTP_PASS;
      else process.env.SMTP_PASS = previousPass;
    }
  });

  it("keeps the Mail attachment control on the admin compose form only", () => {
    const compose = fs.readFileSync(path.join(root, "src/components/admin/crm/Correspondence.tsx"), "utf8");
    assert.match(compose, /id="client-mail-attachments"/);
    assert.match(compose, /Choose files/);
    assert.match(compose, /Review before sending/);
    assert.match(compose, /Attachments/);
    assert.match(compose, /MAIL_ATTACHMENT_MAX_TOTAL_BYTES/);
    assert.equal(compose.includes("18 MB"), false);
    const loadStart = compose.indexOf("const load = useCallback");
    const loadEnd = compose.indexOf("useEffect(() => { load(); }", loadStart);
    const loadFn = compose.slice(loadStart, loadEnd);
    assert.equal(loadFn.includes("setAttachments"), false);
    assert.equal(loadFn.includes("setSubject"), false);
    assert.equal(loadFn.includes("setBody"), false);

    const route = fs.readFileSync(path.join(root, "src/app/api/admin/crm/clients/[id]/correspondence/route.ts"), "utf8");
    assert.match(route, /requireAdmin/);
    assert.match(route, /readClientMailAttachments/);
    assert.match(route, /attachments/);
    assert.match(route, /fixtureEnabled/);
    assert.equal(route.includes("sendClientEmail"), true);

    const publicContact = fs.readFileSync(path.join(root, "src/app/api/contact/route.ts"), "utf8");
    assert.equal(publicContact.includes("readClientMailAttachments"), false);
    assert.equal(publicContact.includes("client-mail-attachments"), false);
  });
});
