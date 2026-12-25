/**
 * Decimal-safe number entry for the admin CRM.
 * Typing "12.", "0.75" or "1670.50" must stay intact until the value is saved.
 */

const DRAFT = /^-?\d*(?:\.\d*)?$/;

/** True while the field is empty or still being typed, including a trailing point. */
export function isDecimalDraft(raw: string): boolean {
  const text = normalizeDecimalText(raw);
  return text === "" || text === "." || text === "-" || text === "-." || DRAFT.test(text);
}

/** Accept a comma as the decimal mark and drop spaces or currency signs. */
export function normalizeDecimalText(raw: string): string {
  return raw.trim().replace(/[£,\s]/g, (char) => (char === "," ? "." : ""));
}

/**
 * Parse a typed or stored number.
 * Incomplete drafts such as "" or "12." return null so the caller can keep the draft.
 * A finished value such as "12.50" returns 12.5.
 */
export function parseDecimal(value: unknown, finished = false): number | null {
  if (value == null || value === "") return null;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string") return null;
  let text = normalizeDecimalText(value);
  if (finished && text.endsWith(".")) text = text.slice(0, -1);
  if (!text || text === "." || text === "-" || text === "-." || text.endsWith(".")) return null;
  if (!DRAFT.test(text)) return null;
  const amount = Number(text);
  return Number.isFinite(amount) ? amount : null;
}

/** Keep a stored number as the text shown in the field. */
export function decimalFieldValue(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return "";
  return String(value);
}

/** Round money to pence. Other CRM figures keep the typed precision. */
export function persistDecimal(value: unknown, kind: "money" | "measure" | "quantity" = "measure"): number | null {
  const parsed = parseDecimal(value, true);
  if (parsed == null) return null;
  if (kind === "money" || kind === "quantity") return Math.round(parsed * 100) / 100;
  return Math.round(parsed * 1000) / 1000;
}

/** Keep payment and measurement decimals when an order is saved. */
export function normalizeOrderNumbers<T extends {
  payment: { price: number | null; deposit: number | null };
  measurements: Record<string, { points: { body: number | null; finished: number | null }[] }>;
}>(order: T): T {
  order.payment.price = persistDecimal(order.payment.price, "money");
  order.payment.deposit = persistDecimal(order.payment.deposit, "money");
  for (const block of Object.values(order.measurements ?? {})) {
    for (const point of block.points ?? []) {
      point.body = persistDecimal(point.body, "measure");
      point.finished = persistDecimal(point.finished, "measure");
    }
  }
  return order;
}
