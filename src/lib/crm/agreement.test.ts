import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { AGREEMENT_FILES, agreementDetails, agreementReadiness, createOrder, withStatus } from "./logic.ts";

const root = path.join(import.meta.dirname, "../../..");

function suit() {
  const order = createOrder({
    type: "suit",
    unit: "cm",
    fields: [],
    measurementGroups: {
      jacket: ["Chest", "Waist"],
      trousers: ["Waist"],
      vest: ["Chest"],
    },
    now: new Date("2026-12-06T12:00:00Z"),
  });
  order.orderNo = "S-100";
  order.header.vestQty = "0";
  order.header.jacketFabricCode = "NAVY-220";
  order.header.liningCode = "CUPRO";
  order.payment = { currency: "GBP", price: 2450, deposit: 800, paidStatus: "deposit" };
  return order;
}

function fillBodies(order: ReturnType<typeof suit>, groups: string[]) {
  for (const group of groups) {
    for (const point of order.measurements[group].points) point.body = 40;
  }
}

describe("service agreement readiness", () => {
  it("stays available while body measurements are missing", () => {
    const order = withStatus(suit(), "in_production");
    fillBodies(order, ["jacket"]);
    const readiness = agreementReadiness(order);
    assert.equal(readiness.ready, true);
    assert.equal(readiness.measurementsFilled, false);
    assert.match(readiness.reason, /any point/);
    assert.equal(readiness.reason.includes("not ready"), false);
    assert.deepEqual(readiness.missing, [{ group: "Trousers", part: "Waist" }]);
  });

  it("does not ask for vest measurements when the suit has no vest", () => {
    const order = withStatus(suit(), "ordered", "Sent to the workroom");
    fillBodies(order, ["jacket", "trousers"]);
    assert.equal(agreementReadiness(order).ready, true);
  });

  it("asks for vest measurements when a vest is included", () => {
    const order = withStatus(suit(), "ordered");
    order.header.vestQty = "1";
    fillBodies(order, ["jacket", "trousers"]);
    const readiness = agreementReadiness(order);
    assert.equal(readiness.ready, true);
    assert.deepEqual(readiness.missing, [{ group: "Vest", part: "Chest" }]);
  });

  it("can be viewed at any point, including draft, before Ordered, and cancelled", () => {
    const draft = suit();
    assert.equal(draft.status, "draft");
    assert.equal(agreementReadiness(draft).measurementsFilled, false);
    assert.equal(agreementReadiness(draft).ready, true);
    const order = suit();
    fillBodies(order, ["jacket", "trousers"]);
    const measured = withStatus(order, "measured");
    const readiness = agreementReadiness(measured);
    assert.equal(readiness.measurementsFilled, true);
    assert.equal(readiness.productionAboutToBegin, false);
    assert.equal(readiness.ready, true);
    assert.equal(agreementReadiness(withStatus(measured, "ordered")).ready, true);
    assert.equal(agreementReadiness(withStatus(measured, "cancelled")).ready, true);
    assert.equal(agreementReadiness(withStatus(measured, "consultation")).ready, true);
  });

  it("shows the client and order details that belong on the agreement", () => {
    const order = withStatus(suit(), "ordered");
    order.deliveryDate = "2027-02-01";
    order.timeline.push({ id: "consult", status: "consultation", at: "2026-11-01", note: "" });
    const lines = Object.fromEntries(agreementDetails(order, {
      name: "James Hart",
      phone: "07700 900123",
      email: "james@example.com",
      address: "Example address, London",
    }).map((line) => [line.label, line.value]));
    assert.equal(lines["Agreement reference"], "S-100");
    assert.equal(lines["Customer name"], "James Hart");
    assert.equal(lines["Customer phone"], "07700 900123");
    assert.equal(lines["Consultation date"], "2026-11-01");
    assert.equal(lines["Garment"], "Suit — jacket 1, trousers 1, no vest");
    assert.match(lines["Cloth, lining and trims"], /NAVY-220/);
    assert.equal(lines["Agreed price"], "£2,450.00");
    assert.equal(lines["Deposit, 70%"], "£1,715.00");
    assert.equal(lines["Balance, 30%"], "£735.00");
    assert.equal(lines["Deposit recorded on the order"], "£800.00");
    assert.equal(lines["Delivery address"], "Example address, London");
    assert.equal(lines["Service"], "Not recorded on this order");
  });
});

describe("approved agreement files", () => {
  it("keeps the approved PDF and Word file off the public site", () => {
    for (const spec of Object.values(AGREEMENT_FILES)) {
      assert.equal(fs.existsSync(path.join(root, "public", spec.filename)), false);
      assert.equal(fs.existsSync(path.join(root, "src/data/admin-documents", spec.filename)), true);
    }
  });

  it("matches the approved file bytes", () => {
    const hashes = {
      "JANKS_Service_Agreement_logo.pdf": "2d316983d2f438825e5060742c98565f1dbdf883a255229980d26a18f5ca67e4",
      "JANKS_Service_Agreement_logo.docx": "3c135ba86338a8576b3ba71629f346df1d56df046e566d21abd8c4774001375b",
    };
    for (const [filename, expected] of Object.entries(hashes)) {
      const bytes = fs.readFileSync(path.join(root, "src/data/admin-documents", filename));
      assert.equal(crypto.createHash("sha256").update(bytes).digest("hex"), expected);
    }
    const pdf = fs.readFileSync(path.join(root, "src/data/admin-documents", AGREEMENT_FILES.pdf.filename));
    assert.equal(pdf.subarray(0, 4).toString(), "%PDF");
  });

  it("serves the files only after the admin check, for an order at any point", () => {
    const source = fs.readFileSync(
      path.join(root, "src/app/api/admin/crm/clients/[id]/orders/[orderId]/agreement/route.ts"),
      "utf8"
    );
    const authAt = source.indexOf("requireAdmin");
    const readyAt = source.indexOf("agreementReadiness");
    const readAt = source.indexOf("readFileSync");
    assert.ok(authAt >= 0 && readyAt > authAt && readAt > readyAt);
    assert.equal(source.includes("src/data/admin-documents"), true);
    const config = fs.readFileSync(path.join(root, "next.config.ts"), "utf8");
    assert.equal(config.includes('"/api/admin/crm/clients/[id]/orders/[orderId]/agreement"'), true);
    const page = fs.readFileSync(
      path.join(root, "src/app/admin/clients/[id]/orders/[orderId]/agreement/page.tsx"),
      "utf8",
    );
    assert.equal(page.includes("!readiness.ready"), false);
    assert.equal(page.includes("stay closed"), false);
    assert.equal(page.includes("View PDF"), true);
    assert.equal(page.includes("Download PDF"), true);
    assert.equal(page.includes("Download Word"), true);
  });
});
