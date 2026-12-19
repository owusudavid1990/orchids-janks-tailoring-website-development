import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { customerFooterHtml, customerFooterText, LOGO_URL, MAILING_LIST_URL, SHOP_URL } from "./email-footer.ts";
import { renderClientEmail } from "./crm/mail.ts";
import { composeBookingConfirmed, renderBookingShell } from "./booking-emails.ts";
import { renderVisitorConfirmation } from "./visitor-email.ts";

const root = path.join(import.meta.dirname, "../..");

function assertCustomerClose(value: string) {
  assert.match(value, /Kwaku Acheampong/);
  assert.match(value, /CEO &(?:amp;)? Creative Director, JANKS Tailoring Ltd/);
  assert.match(value, /jankstailoring\.com/);
  assert.match(value, /jankstailoring@gmail\.com/);
  assert.match(value, /\+44 7565 533096/);
  assert.match(value, /https:\/\/jankstailoring\.com\/book/);
  assert.match(value, /WELCOME15/);
  assert.match(value, /15% OFF YOUR FIRST ORDER/);
  assert.match(value, /Ties, cufflinks, and pocket squares — ready to ship/);
  assert.match(value, /Does not combine with other offers/);
  assert.match(value, /Free UK delivery on orders of £50 and over/);
  assert.equal(value.includes("15% off 3 collections"), false);
  assert.match(value, /WELCOME10/);
  assert.match(value, /10% off entire order, one use per customer/);
  assert.match(value, /JANKSWELCOME15/);
  assert.match(value, /New Customer Welcome Offer/);
  assert.match(value, /Complete the look/);
  assert.match(value, /£5 off a pocket square with any tie, applied automatically/);
  assert.match(value, /Join our mailing list/);
  assert.equal(value.includes("Black Friday"), false);
  assert.equal(value.includes("+44 7828 338172"), false);
  assert.equal(value.includes("7828"), false);
}

describe("customer email signature and offers", () => {
  it("puts the logo, signature, offers and mailing list in the HTML close", () => {
    for (const tone of ["light", "dark"] as const) {
      const html = customerFooterHtml(tone);
      assertCustomerClose(html);
      assert.match(html, new RegExp(LOGO_URL.replace(/[.]/g, "\\.")));
      assert.equal(html.includes("janks-logo.webp"), false);
      assert.equal(html.includes("background:#000000"), false);
      assert.equal(html.includes("cufflink-collection.webp"), false);
      assert.match(html, /welcome15-popup\.png/);
      assert.match(html, /href="https:\/\/jankstailoring\.com\/category"/);
      assert.match(html, new RegExp(`href="${SHOP_URL}"`));
      assert.match(html, new RegExp(`href="${MAILING_LIST_URL}"`));
      assert.ok(html.indexOf("Kwaku Acheampong") < html.indexOf("Welcome to JANKS"));
      assert.ok(html.indexOf("Welcome to JANKS") < html.indexOf("WELCOME10"));
      assert.ok(html.indexOf("WELCOME10") < html.indexOf("Join our mailing list"));
      assert.equal(html.includes("<style"), false);
    }
  });

  it("keeps the plain-text close in the same order, with clickable urls", () => {
    const text = customerFooterText();
    assertCustomerClose(text);
    assert.equal(text.includes("<"), false);
    assert.ok(text.indexOf("Kwaku Acheampong") < text.indexOf("Current offers"));
    assert.ok(text.indexOf("Current offers") < text.indexOf("Join our mailing list"));
    assert.match(text, /Browse accessories: https:\/\/jankstailoring\.com\/category/);
    assert.equal(text.split(SHOP_URL).length, 4);
  });

  it("appends the close after an admin client message and escapes the message", () => {
    const rendered = renderClientEmail("See you Thursday.\nBring the <cloth> sample.");
    assert.match(rendered.text, /^See you Thursday\./);
    assert.ok(rendered.text.indexOf("See you Thursday.") < rendered.text.indexOf("Kwaku Acheampong"));
    assert.ok(rendered.html.indexOf("See you Thursday.") < rendered.html.indexOf("Kwaku Acheampong"));
    assert.match(rendered.html, /Bring the &lt;cloth&gt; sample\./);
    assert.equal(rendered.html.includes("<cloth>"), false);
    assertCustomerClose(rendered.html);
    assertCustomerClose(rendered.text);
  });

  it("adds the close to a customer booking email and leaves the team shell without it", () => {
    const confirmed = composeBookingConfirmed({
      reference: "BK-204",
      service: "Consultation",
      date: "2026-12-20",
      time: "14:00",
      firstName: "Ada",
      lastName: "Mensah",
      email: "ada@example.com",
      phone: "+44 7700 900123",
      extras: [],
    });
    assert.match(confirmed.html, /Your appointment is confirmed/);
    assert.match(confirmed.text, /Your appointment is confirmed/);
    assert.ok(confirmed.html.indexOf("Your appointment is confirmed") < confirmed.html.indexOf("Kwaku Acheampong"));
    assert.ok(confirmed.text.indexOf("Dear Ada,") < confirmed.text.indexOf("Kwaku Acheampong"));
    assertCustomerClose(confirmed.html);
    assertCustomerClose(confirmed.text);
    assert.match(confirmed.html, /janks-signature-logo\.png/);
    assert.equal(confirmed.html.includes("janks-logo.webp"), false);

    const team = renderBookingShell("New Appointment Booked", "Reference BK-204", "<p>Client: Ada Mensah</p>", false);
    assert.match(team, /New Appointment Booked/);
    assert.equal(team.includes("Kwaku Acheampong"), false);
    assert.equal(team.includes("WELCOME15"), false);
    assert.equal(team.includes("Join our mailing list"), false);
    assert.equal(team.includes("janks-signature-logo.png"), false);
    assert.equal(team.includes("janks-logo.webp"), false);
  });

  it("adds the close to the visitor confirmation and not to the team contact notice", () => {
    const visitor = renderVisitorConfirmation({
      isConsultation: true,
      nameHtml: "Ada",
      nameText: "Ada",
      serviceHtml: "Bespoke Suit",
      serviceText: "Bespoke Suit",
      messageHtml: "A June wedding.",
      messageText: "A June wedding.",
    });
    assert.match(visitor.html, /Consultation Request Received/);
    assert.match(visitor.html, /A June wedding\./);
    assert.ok(visitor.html.indexOf("A June wedding.") < visitor.html.indexOf("Kwaku Acheampong"));
    assertCustomerClose(visitor.html);
    assertCustomerClose(visitor.text);

    const route = fs.readFileSync(path.join(root, "src/app/api/contact/route.ts"), "utf8");
    const team = route.slice(route.indexOf("// Notify JANKS team"), route.indexOf("// Confirm to the visitor"));
    assert.match(team, /to: process\.env\.NOTIFY_EMAIL/);
    assert.equal(team.includes("Kwaku"), false);
    assert.equal(team.includes("WELCOME15"), false);
    assert.equal(team.includes("customerFooter"), false);
    assert.match(route.slice(route.indexOf("// Confirm to the visitor")), /to: emailRaw/);
  });

  it("leaves atelier reminders without the customer close", () => {
    const mail = fs.readFileSync(path.join(root, "src/lib/crm/mail.ts"), "utf8");
    const digest = mail.slice(mail.indexOf("export async function sendCrmDigest"), mail.indexOf("function escape"));
    assert.match(digest, /to,/);
    assert.match(digest, /No client has been emailed/);
    assert.equal(digest.includes("Kwaku"), false);
    assert.equal(digest.includes("WELCOME15"), false);
    assert.equal(digest.includes("customerFooter"), false);
  });

  it("anchors the homepage mailing list without changing its wording", () => {
    const home = fs.readFileSync(path.join(root, "src/app/HomeClient.tsx"), "utf8");
    assert.match(home, /<section id="mailing-list"/);
    assert.match(home, /Join the JANKS Family/);
    assert.match(home, /Style notes, fabric stories, and early access to new commissions — delivered once a month, never more\./);
    assert.match(home, /You&apos;re on the list\. Welcome to the JANKS family\./);
  });
});
