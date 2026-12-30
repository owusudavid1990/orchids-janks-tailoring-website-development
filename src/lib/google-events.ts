/**
 * Google tag conversion events.
 *
 * The connected tag GT-T5JXSJML is loaded once in src/app/layout.tsx and
 * already sends hits to GA4 G-HFWSNXJXKH and Google Ads AW-18336841812.
 * This module only reports a booking or quote after the server confirms
 * the submission. It never fires on page view, field focus, or a failed
 * submit, and it never sends personal details.
 *
 * Every call is a no-op if the tag has not loaded — analytics must never
 * interrupt a form submission.
 */

export const GOOGLE_CURRENCY = "GBP";

const PII_KEYS = new Set([
  "email",
  "phone",
  "name",
  "firstName",
  "lastName",
  "first_name",
  "last_name",
  "full_name",
  "address",
  "message",
  "notes",
  "consultationTopic",
]);

const firedKeys = new Set<string>();

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

/** Starting prices from the booking form, in GBP. Consultation has no listed price. */
export function knownServiceValueGbp(service?: string): number | undefined {
  if (!service) return undefined;
  const key = service.trim().toLowerCase();
  if (key === "bespoke" || key === "bespoke suit") return 1200;
  if (key === "mtm" || key === "made-to-measure" || key === "made to measure") return 650;
  if (key === "custom-shirt" || key.startsWith("custom shirt")) return 85;
  return undefined;
}

function sanitize(params: Record<string, unknown>): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(params)) {
    if (PII_KEYS.has(key)) continue;
    if (value === undefined || value === "") continue;
    clean[key] = value;
  }
  return clean;
}

function gtagEvent(name: string, params: Record<string, unknown>) {
  try {
    if (typeof window === "undefined") return;
    const payload = sanitize(params);
    if (typeof window.gtag === "function") {
      window.gtag("event", name, payload);
      return;
    }
    window.dataLayer = window.dataLayer || [];
    // The existing loader defines gtag as `dataLayer.push(arguments)`.
    const push = function () {
      window.dataLayer!.push(arguments);
    };
    push("event", name, payload);
  } catch {
    // Analytics must never interrupt the user
  }
}

function fireOnce(key: string, send: () => void) {
  if (!key || firedKeys.has(key)) return;
  firedKeys.add(key);
  send();
}

function leadParams(input: {
  serviceType?: string;
  value?: number;
  transactionId?: string;
  formId?: string;
  leadSource: "book_appointment" | "request_quote";
}): Record<string, unknown> {
  return {
    currency: GOOGLE_CURRENCY,
    lead_source: input.leadSource,
    ...(input.serviceType ? { service_type: input.serviceType } : {}),
    ...(input.value !== undefined ? { value: input.value } : {}),
    ...(input.transactionId ? { transaction_id: input.transactionId } : {}),
    ...(input.formId ? { form_id: input.formId } : {}),
  };
}

/** A booking was accepted by /api/book. */
export function trackBookAppointment(input: {
  serviceType?: string;
  serviceId?: string;
  transactionId: string;
}) {
  const serviceType = input.serviceType || input.serviceId;
  const value =
    knownServiceValueGbp(input.serviceId) ?? knownServiceValueGbp(input.serviceType);

  fireOnce(`book:${input.transactionId}`, () => {
    const shared = leadParams({
      serviceType,
      value,
      transactionId: input.transactionId,
      leadSource: "book_appointment",
    });
    gtagEvent("generate_lead", shared);
    gtagEvent("book_appointment", {
      currency: GOOGLE_CURRENCY,
      ...(serviceType ? { service_type: serviceType } : {}),
      ...(value !== undefined ? { value } : {}),
      transaction_id: input.transactionId,
    });
  });
}

/** A quote, consultation request, or contact message was accepted by /api/contact. */
export function trackRequestQuote(input: {
  serviceType?: string;
  formId: string;
  submissionId: string;
}) {
  const value = knownServiceValueGbp(input.serviceType);

  fireOnce(`quote:${input.formId}:${input.submissionId}`, () => {
    const shared = leadParams({
      serviceType: input.serviceType,
      value,
      formId: input.formId,
      leadSource: "request_quote",
    });
    gtagEvent("generate_lead", shared);
    gtagEvent("request_quote", {
      currency: GOOGLE_CURRENCY,
      ...(input.serviceType ? { service_type: input.serviceType } : {}),
      ...(value !== undefined ? { value } : {}),
      form_id: input.formId,
    });
  });
}

/** Used by tests to isolate once-only firing. */
export function resetGoogleEventFires() {
  firedKeys.clear();
}
