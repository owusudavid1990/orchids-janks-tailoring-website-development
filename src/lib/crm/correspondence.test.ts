import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  correspondenceThread,
  documentFromProfile,
  emptyDocument,
  htmlToPlainText,
  mailboxMatchesClient,
  mergeCorrespondence,
  prepareClientEmail,
  type BookingMatchInput,
  type CrmDocument,
  type MailboxNote,
} from "./logic.ts";

function docWith(letters: CrmDocument["correspondence"]): CrmDocument {
  return { ...emptyDocument(), correspondence: letters };
}

const booking: BookingMatchInput = {
  id: "b1",
  email: "james@example.com",
  phone: null,
  bookingDate: "2026-12-01",
  bookingTime: "14:00",
  service: "Home consultation",
  firstName: "James",
  lastName: "Hart",
  status: "confirmed",
  reference: "BK-1",
  createdAt: "2026-11-20T10:00:00.000Z",
  details: { notes: "Wedding in June" },
};

describe("client correspondence", () => {
  it("shows a stored booking enquiry and does not invent an email", () => {
    const items = correspondenceThread(emptyDocument(), [booking]);
    assert.equal(items.length, 1);
    assert.equal(items[0].kind, "booking");
    assert.equal(items[0].from, "james@example.com");
    assert.match(items[0].body, /Wedding in June/);
    assert.equal(items.some((item) => item.kind === "email"), false);
  });

  it("keeps a letter that an older save did not know about", () => {
    const stored = docWith([{ id: "letter-1", at: "2026-12-02T09:00:00.000Z", to: "james@example.com", subject: "Fitting", body: "Thursday at 2.", orderId: null }]);
    const incoming = emptyDocument();
    incoming.customerCode = "EX-1001";
    const merged = mergeCorrespondence(incoming, stored);
    assert.equal(merged.customerCode, "EX-1001");
    assert.equal(merged.correspondence.length, 1);
    assert.equal(merged.correspondence[0].subject, "Fitting");
  });

  it("reads letters saved on an older client record", () => {
    const { doc } = documentFromProfile({
      crmVersion: 2,
      correspondence: [{ id: "letter-2", at: "2026-12-03T09:00:00.000Z", to: "james@example.com", subject: "Cloth", body: "Navy.", orderId: "order-1" }],
    });
    assert.equal(doc.correspondence[0].subject, "Cloth");
    assert.equal(documentFromProfile({ crmVersion: 2 }).doc.correspondence.length, 0);
  });

  it("keeps mailbox mail only when it is to or from this client", () => {
    const own: MailboxNote = {
      id: "mailbox:<own@mail>",
      at: "2026-12-10T09:00:00.000Z",
      from: "James Hart <james@example.com>",
      to: ["jankstailoring@gmail.com"],
      cc: [],
      subject: "Cloth",
      body: "Can we use navy?",
    };
    const sent: MailboxNote = {
      id: "mailbox:<sent@mail>",
      at: "2026-12-11T09:00:00.000Z",
      from: "jankstailoring@gmail.com",
      to: ["james@example.com"],
      cc: ["someoneelse@example.com"],
      subject: "Re: Cloth",
      body: "Navy is available.",
    };
    const other: MailboxNote = {
      id: "mailbox:<other@mail>",
      at: "2026-12-12T09:00:00.000Z",
      from: "other@example.com",
      to: ["jankstailoring@gmail.com"],
      cc: [],
      subject: "Another client",
      body: "This must not appear.",
    };
    assert.equal(mailboxMatchesClient(other, "james@example.com"), false);
    assert.equal(mailboxMatchesClient(own, "james@example.com"), true);
    const items = correspondenceThread(emptyDocument(), [], [own, sent, other], "james@example.com");
    assert.deepEqual(items.map((item) => item.subject), ["Re: Cloth", "Cloth"]);
    assert.equal(items.find((item) => item.subject === "Cloth")?.direction, "in");
    assert.equal(items.find((item) => item.subject === "Re: Cloth")?.direction, "out");
    assert.equal(items.find((item) => item.subject === "Re: Cloth")?.to, "james@example.com");
    assert.equal(items.some((item) => item.body.includes("must not appear")), false);
    assert.equal(items.some((item) => item.from.includes("someoneelse") || item.to.includes("someoneelse")), false);
  });

  it("does not call a third-party sender Sent, and keeps their real addresses", () => {
    const invoice: MailboxNote = {
      id: "mailbox:xero",
      at: "2026-12-12T09:00:00.000Z",
      from: "messaging-service@post.xero.com",
      to: ["nketia53@gmail.com"],
      cc: [],
      subject: "Invoice #JNKT-0001 from JANKS tailoring ltd is due",
      body: "Amount due",
    };
    const [item] = correspondenceThread(emptyDocument(), [], [invoice], "nketia53@gmail.com", "jankstailoring@gmail.com");
    assert.equal(item.direction, "other");
    assert.equal(item.from, "messaging-service@post.xero.com");
    assert.equal(item.to, "nketia53@gmail.com");
  });

  it("turns an HTML-only appointment into readable text", () => {
    const text = htmlToPlainText(
      "<html><body><p>Appointment Confirmed</p><p>Saturday, 19 December 2026 at 9:00 am</p><p>Service Consultation</p></body></html>",
    );
    assert.match(text, /Appointment Confirmed/);
    assert.match(text, /Saturday, 19 December 2026 at 9:00 am/);
    assert.equal(text.includes("<"), false);
    assert.equal(htmlToPlainText("<style>p{color:red}</style><p>Dear Kwaku</p>").includes("color"), false);
    assert.match(htmlToPlainText("<style>p{color:red}</style><p>Dear Kwaku</p>"), /Dear Kwaku/);
  });

  it("does not scan an inlined image, and says the message contains one", () => {
    const huge = `<img src="data:image/jpeg;base64,${"A".repeat(2_000_000)}">`;
    const text = htmlToPlainText(huge);
    assert.equal(text, "This message contains an image.");
    assert.equal(text.includes("AAAA"), false);
    const withWords = htmlToPlainText(`<p>Appointment Confirmed</p>${huge}`);
    assert.match(withWords, /Appointment Confirmed/);
    assert.equal(withWords.includes("AAAA"), false);
  });

  it("does not show mailbox mail when the client has no address", () => {
    const note: MailboxNote = {
      id: "mailbox:1",
      at: "2026-12-10T09:00:00.000Z",
      from: "james@example.com",
      to: ["jankstailoring@gmail.com"],
      cc: [],
      subject: "Hello",
      body: "There",
    };
    assert.equal(correspondenceThread(emptyDocument(), [], [note]).length, 0);
  });

  it("addresses only the open client's email, and only after review", () => {
    assert.equal(prepareClientEmail({ confirm: false, subject: "Hello", body: "There", clientEmail: "james@example.com" }).ok, false);
    assert.equal(prepareClientEmail({ confirm: true, subject: "Hello", body: "There", clientEmail: "" }).ok, false);
    const ready = prepareClientEmail({ confirm: true, subject: " Hello ", body: " See you Thursday. ", clientEmail: "james@example.com" });
    assert.equal(ready.ok, true);
    if (ready.ok) {
      assert.equal(ready.to, "james@example.com");
      assert.equal(ready.subject, "Hello");
      assert.equal(ready.body, "See you Thursday.");
    }
  });
});

describe("mail compose stays put when earlier emails arrive", () => {
  const root = path.join(import.meta.dirname, "../../..");

  it("renders the compose form before the thread and does not clear the draft while loading", () => {
    const source = fs.readFileSync(path.join(root, "src/components/admin/crm/Correspondence.tsx"), "utf8");
    const formAt = source.indexOf('id="client-mail-form"');
    const listAt = source.indexOf("thread.items.map");
    assert.ok(formAt > 0 && listAt > formAt);
    const loadStart = source.indexOf("const load = useCallback");
    const loadEnd = source.indexOf("useEffect(() => { load(); }", loadStart);
    const loadFn = source.slice(loadStart, loadEnd);
    assert.equal(loadFn.includes("setSubject"), false);
    assert.equal(loadFn.includes("setBody"), false);
    assert.equal(loadFn.includes("setAttachments"), false);
    const config = fs.readFileSync(path.join(root, "next.config.ts"), "utf8");
    assert.equal(config.includes('pathname.startsWith("/api/admin")'), true);
    assert.equal(config.includes('handler: "NetworkOnly"'), true);
  });

  it("deletes a booking without sending email", () => {
    const source = fs.readFileSync(path.join(root, "src/app/api/admin/bookings/route.ts"), "utf8");
    const start = source.indexOf("export async function DELETE");
    const end = source.indexOf("function fixtureBooking", start);
    assert.ok(start > 0 && end > start);
    const fn = source.slice(start, end);
    assert.equal(fn.includes("requireAdmin"), true);
    assert.equal(fn.includes("deleteBooking"), true);
    assert.equal(fn.includes("sendBooking"), false);
  });
});
