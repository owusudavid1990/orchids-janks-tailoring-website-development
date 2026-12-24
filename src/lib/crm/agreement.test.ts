import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { fillAgreementDocx, fillAgreementPdf, agreementValueCells } from "./agreement-document.ts";
import {
  AGREEMENT_FILES,
  agreementDetails,
  agreementReadiness,
  agreementSource,
  createOrder,
  duplicateOrder,
  parseAgreementForm,
  resolveAgreementForm,
  withStatus,
  type AgreementForm,
} from "./logic.ts";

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

  it("prefills the party lines from the client and the order, and keeps a saved edit separate", () => {
    const order = withStatus(suit(), "ordered");
    order.orderDate = "2026-12-06";
    order.timeline.push({ id: "consult", status: "consultation", at: "2026-11-01", note: "" });
    const party = { name: "James Hart", phone: "07700 900123", email: "james@example.com", address: "London" };
    const source = agreementSource(order, party, new Date("2026-07-01T23:30:00Z"));
    assert.equal(source.reference, "S-100");
    assert.equal(source.date, "2026-12-06");
    assert.equal(source.customerName, "James Hart");
    assert.equal(source.phone, "07700 900123");
    assert.equal(source.email, "james@example.com");
    assert.equal(source.consultationDate, "2026-11-01");

    order.orderDate = "";
    order.timeline = order.timeline.filter((event) => event.status !== "consultation");
    const open = agreementSource(order, { ...party, phone: "  ", email: "" }, new Date("2026-07-01T23:30:00Z"));
    assert.equal(open.date, "2026-07-02");
    assert.equal(open.phone, "");
    assert.equal(open.email, "");
    assert.equal(open.consultationDate, "");

    const edited: AgreementForm = {
      reference: "REF-EDITED",
      date: "1 May 2026",
      customerName: "Edited Client",
      phone: "",
      email: "edited@example.com",
      consultationDate: "2 May 2026",
    };
    order.agreement = edited;
    order.orderNo = "S-100";
    const resolved = resolveAgreementForm(order, party, new Date("2026-12-18T12:00:00Z"));
    assert.deepEqual(resolved, edited);
    assert.equal(order.orderNo, "S-100");
    assert.equal(parseAgreementForm({ ...edited, reference: "x".repeat(161) }), null);
    const copy = duplicateOrder(order, new Date("2026-12-18T12:00:00Z"));
    assert.equal(copy.agreement, undefined);
    assert.equal(copy.orderNo, "");
    assert.equal(copy.invoiceNo, undefined);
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
    const putAt = source.indexOf("export async function PUT");
    assert.ok(putAt > readAt);
    assert.ok(source.indexOf("requireAdmin", putAt) > putAt);
    assert.ok(source.indexOf("saveOrderAgreement", putAt) > source.indexOf("requireAdmin", putAt));
    const repo = fs.readFileSync(path.join(root, "src/lib/crm/repository.ts"), "utf8");
    const saveAt = repo.indexOf("export async function saveOrderAgreement");
    const nextFn = repo.indexOf("export async function", saveAt + 10);
    const saveFn = repo.slice(saveAt, nextFn);
    assert.equal(saveFn.includes("order.agreement"), true);
    assert.equal(saveFn.includes("updateClient"), false);
    assert.equal(saveFn.includes("first_name"), false);
    assert.equal(saveFn.includes("order.orderNo ="), false);
  });

  it("writes the party lines into the Word file and the PDF, and leaves empty lines blank", async () => {
    const form: AgreementForm = {
      reference: "EX-S-1001",
      date: "2026-12-18",
      customerName: "James Hart",
      phone: "07700 900123",
      email: "example.james.hart@example.com",
      consultationDate: "2026-11-27",
    };
    const docxPath = path.join(root, "src/data/admin-documents", AGREEMENT_FILES.docx.filename);
    const pdfPath = path.join(root, "src/data/admin-documents", AGREEMENT_FILES.pdf.filename);
    const beforeDocx = crypto.createHash("sha256").update(fs.readFileSync(docxPath)).digest("hex");
    const beforePdf = crypto.createHash("sha256").update(fs.readFileSync(pdfPath)).digest("hex");
    const filledDocx = await fillAgreementDocx(fs.readFileSync(docxPath), form);
    const xml = await (await import("jszip")).default.loadAsync(filledDocx).then((zip) => zip.file("word/document.xml")!.async("string"));
    assert.deepEqual(agreementValueCells(xml, "Agreement reference"), ["EX-S-1001"]);
    assert.equal(agreementValueCells(xml, "Date")[0], "2026-12-18");
    assert.equal(xml.split("2026-12-18").length - 1, 1);
    assert.deepEqual(agreementValueCells(xml, "Customer name"), ["James Hart"]);
    assert.deepEqual(agreementValueCells(xml, "Customer phone"), ["07700 900123"]);
    assert.deepEqual(agreementValueCells(xml, "Customer email"), ["example.james.hart@example.com"]);
    assert.deepEqual(agreementValueCells(xml, "Consultation date"), ["2026-11-27"]);
    assert.equal(xml.includes("Not recorded"), false);
    assert.equal(xml.includes("JANKS TAILORING LTD"), true);
    assert.equal(xml.includes("Kwaku Acheampong, CEO"), true);
    assert.equal(xml.includes("A 70% deposit is required before work begins."), true);
    const logo = await (await import("jszip")).default.loadAsync(filledDocx).then((zip) => zip.file("word/media/image1.png")!.async("nodebuffer"));
    const originalLogo = await (await import("jszip")).default.loadAsync(fs.readFileSync(docxPath)).then((zip) => zip.file("word/media/image1.png")!.async("nodebuffer"));
    assert.equal(Buffer.from(logo).equals(Buffer.from(originalLogo)), true);

    const blankPhone = { ...form, phone: "", consultationDate: "" };
    const blankXml = await fillAgreementDocx(fs.readFileSync(docxPath), blankPhone).then((bytes) =>
      import("jszip").then((mod) => mod.default.loadAsync(bytes).then((zip) => zip.file("word/document.xml")!.async("string")))
    );
    assert.deepEqual(agreementValueCells(blankXml, "Customer phone"), [""]);
    assert.deepEqual(agreementValueCells(blankXml, "Consultation date"), [""]);
    assert.equal(blankXml.includes("Not recorded"), false);

    const filledPdf = await fillAgreementPdf(fs.readFileSync(pdfPath), form);
    assert.equal(filledPdf.subarray(0, 4).toString(), "%PDF");
    assert.ok(filledPdf.length > fs.readFileSync(pdfPath).length);
    const text = pdfPageText(filledPdf);
    assert.match(text, /EX-S-1001/);
    assert.match(text, /James Hart/);
    assert.match(text, /example\.james\.hart@example\.com/);
    assert.match(text, /2026-12-18/);
    assert.match(text, /07700 900123/);
    assert.match(text, /2026-11-27/);
    assert.equal(text.includes("Not recorded"), false);
    assert.match(text, /JANKS TAILORING LTD/);

    const cleared = pdfPageText(await fillAgreementPdf(fs.readFileSync(pdfPath), blankPhone));
    assert.equal(cleared.includes("07700 900123"), false);
    assert.equal(cleared.includes("2026-11-27"), false);
    assert.match(cleared, /James Hart/);

    assert.equal(crypto.createHash("sha256").update(fs.readFileSync(docxPath)).digest("hex"), beforeDocx);
    assert.equal(crypto.createHash("sha256").update(fs.readFileSync(pdfPath)).digest("hex"), beforePdf);
  });
});

function pdfPageText(bytes: Buffer): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "agreement-"));
  const file = path.join(dir, "agreement.pdf");
  fs.writeFileSync(file, bytes);
  try {
    return execFileSync("pdftotext", ["-layout", file, "-"], { encoding: "utf8" });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
