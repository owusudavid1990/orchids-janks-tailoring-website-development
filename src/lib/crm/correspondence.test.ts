import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  correspondenceThread,
  documentFromProfile,
  emptyDocument,
  mergeCorrespondence,
  prepareClientEmail,
  type BookingMatchInput,
  type CrmDocument,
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
