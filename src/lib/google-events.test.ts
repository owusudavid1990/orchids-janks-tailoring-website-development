import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, it } from "node:test";
import {
  knownServiceValueGbp,
  resetGoogleEventFires,
  trackBookAppointment,
  trackRequestQuote,
} from "./google-events.ts";

const root = path.join(import.meta.dirname, "../..");

type GtagCall = unknown[];

function installWindow() {
  const calls: GtagCall[] = [];
  const dataLayer: unknown[] = [];
  (globalThis as { window?: unknown }).window = {
    dataLayer,
    gtag: (...args: unknown[]) => {
      calls.push(args);
    },
  };
  return { calls, dataLayer };
}

function eventCalls(calls: GtagCall[]) {
  return calls.filter((call) => call[0] === "event");
}

describe("Google conversion events", () => {
  beforeEach(() => {
    resetGoogleEventFires();
  });

  afterEach(() => {
    resetGoogleEventFires();
    delete (globalThis as { window?: unknown }).window;
  });

  it("maps listed starting prices and leaves consultation unpriced", () => {
    assert.equal(knownServiceValueGbp("Bespoke Suit"), 1200);
    assert.equal(knownServiceValueGbp("Made-to-Measure"), 650);
    assert.equal(knownServiceValueGbp("Custom Shirt — £85, as an add-on to your suit"), 85);
    assert.equal(knownServiceValueGbp("consultation"), undefined);
    assert.equal(knownServiceValueGbp("Consultation"), undefined);
  });

  it("fires generate_lead and book_appointment once after a booking, with no PII", () => {
    const { calls } = installWindow();
    trackBookAppointment({
      serviceType: "Made-to-Measure",
      serviceId: "mtm",
      transactionId: "JNK-ABC123",
    });
    trackBookAppointment({
      serviceType: "Made-to-Measure",
      serviceId: "mtm",
      transactionId: "JNK-ABC123",
    });

    const events = eventCalls(calls);
    assert.equal(events.length, 2);
    assert.deepEqual(events[0], [
      "event",
      "generate_lead",
      {
        currency: "GBP",
        lead_source: "book_appointment",
        service_type: "Made-to-Measure",
        value: 650,
        transaction_id: "JNK-ABC123",
      },
    ]);
    assert.deepEqual(events[1], [
      "event",
      "book_appointment",
      {
        currency: "GBP",
        service_type: "Made-to-Measure",
        value: 650,
        transaction_id: "JNK-ABC123",
      },
    ]);

    const serialized = JSON.stringify(events);
    for (const pii of ["email", "phone", "firstName", "lastName", "@"]) {
      assert.equal(serialized.includes(pii), false, pii);
    }
  });

  it("omits value when the service has no listed price", () => {
    const { calls } = installWindow();
    trackBookAppointment({
      serviceType: "Consultation",
      serviceId: "consultation",
      transactionId: "JNK-CONSULT",
    });
    const generateLead = eventCalls(calls)[0][2] as Record<string, unknown>;
    assert.equal("value" in generateLead, false);
    assert.equal(generateLead.currency, "GBP");
  });

  it("fires generate_lead and request_quote once after a quote, with no PII", () => {
    const { calls } = installWindow();
    trackRequestQuote({
      serviceType: "Bespoke Suit",
      formId: "homepage_consultation",
      submissionId: "sub-1",
    });
    trackRequestQuote({
      serviceType: "Bespoke Suit",
      formId: "homepage_consultation",
      submissionId: "sub-1",
    });

    const events = eventCalls(calls);
    assert.equal(events.length, 2);
    assert.equal(events[0][1], "generate_lead");
    assert.equal(events[1][1], "request_quote");
    assert.deepEqual(events[1][2], {
      currency: "GBP",
      service_type: "Bespoke Suit",
      value: 1200,
      form_id: "homepage_consultation",
    });
  });

  it("does not fire when there is no browser window", () => {
    trackBookAppointment({
      serviceType: "Bespoke Suit",
      serviceId: "bespoke",
      transactionId: "JNK-SERVER",
    });
    trackRequestQuote({ formId: "contact", submissionId: "server" });
  });

  it("keeps the existing Google tag loader and does not fire conversions from layout or page view", () => {
    const layout = fs.readFileSync(path.join(root, "src/app/layout.tsx"), "utf8");
    assert.match(layout, /gtag\/js\?id=GT-T5JXSJML/);
    assert.match(layout, /gtag\('config', 'GT-T5JXSJML'\)/);
    assert.equal(layout.includes("generate_lead"), false);
    assert.equal(layout.includes("book_appointment"), false);
    assert.equal(layout.includes("request_quote"), false);
    assert.equal(layout.includes("ads_conversion"), false);

    const bookPage = fs.readFileSync(path.join(root, "src/app/book/page.tsx"), "utf8");
    const successBlock = bookPage.slice(bookPage.indexOf("if (!res.ok || !data.success)"));
    assert.match(successBlock, /trackBookAppointment\(/);
    assert.equal(bookPage.includes("ads_conversion"), false);
    const effects = [...bookPage.matchAll(/useEffect\(\(\) => \{[\s\S]*?\n  \}, \[[^\]]*\]\);/g)].map((match) => match[0]);
    assert.equal(effects.length > 0, true);
    for (const effect of effects) {
      assert.equal(effect.includes("trackBookAppointment"), false);
      assert.equal(effect.includes("gtag"), false);
    }

    const contactPage = fs.readFileSync(path.join(root, "src/app/contact/page.tsx"), "utf8");
    assert.match(contactPage, /if \(!res\.ok\)/);
    assert.match(contactPage, /trackRequestQuote\(/);

    const home = fs.readFileSync(path.join(root, "src/app/HomeClient.tsx"), "utf8");
    assert.match(home, /if \(res\.ok\)/);
    assert.match(home, /trackRequestQuote\(/);
    const newsletter = home.slice(home.indexOf("handleNewsletterSubmit"), home.indexOf("useEffect"));
    assert.equal(newsletter.includes("trackRequestQuote"), false);
  });
});
