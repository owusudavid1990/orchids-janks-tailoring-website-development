/**
 * Sequential JANKS order references and invoice numbers.
 * Existing saved values are kept. New values are unique for the London year.
 */

import { londonToday, type CrmDocument, type Order } from "./logic.ts";

export const ORDER_REFERENCE_PREFIX = "JANKS";
export const INVOICE_NUMBER_PREFIX = "INV";

const SEQUENCE_WIDTH = 4;

export function numberingYear(now = new Date()): string {
  return londonToday(now).slice(0, 4);
}

export function formatSequentialNumber(prefix: string, year: string, sequence: number): string {
  const width = Math.max(SEQUENCE_WIDTH, String(sequence).length);
  return `${prefix}-${year}-${String(sequence).padStart(width, "0")}`;
}

export function parseSequentialNumber(value: string, prefix: string): { year: string; sequence: number } | null {
  const match = normalizeNumber(value).match(new RegExp(`^${escapePrefix(prefix)}-(\\d{4})-(\\d+)$`, "i"));
  if (!match) return null;
  const sequence = Number(match[2]);
  if (!Number.isInteger(sequence) || sequence < 1) return null;
  return { year: match[1], sequence };
}

export function normalizeNumber(value: string | null | undefined): string {
  return (value ?? "").replace(/\s+/g, " ").trim();
}

export function sameNumber(left: string | null | undefined, right: string | null | undefined): boolean {
  const a = normalizeNumber(left);
  const b = normalizeNumber(right);
  return Boolean(a) && a.toUpperCase() === b.toUpperCase();
}

function escapePrefix(prefix: string): string {
  return prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function usedSet(used: Iterable<string>): Set<string> {
  const taken = new Set<string>();
  for (const raw of used) {
    const value = normalizeNumber(raw);
    if (value) taken.add(value.toUpperCase());
  }
  return taken;
}

/** Next unused PREFIX-YYYY-XXXX value for the London year. */
export function nextSequentialNumber(prefix: string, used: Iterable<string>, now = new Date()): string {
  const year = numberingYear(now);
  const taken = usedSet(used);
  let max = 0;
  for (const value of taken) {
    const parsed = parseSequentialNumber(value, prefix);
    if (parsed && parsed.year === year) max = Math.max(max, parsed.sequence);
  }
  let sequence = max + 1;
  let candidate = formatSequentialNumber(prefix, year, sequence);
  while (taken.has(candidate.toUpperCase())) {
    sequence += 1;
    candidate = formatSequentialNumber(prefix, year, sequence);
  }
  return candidate;
}

export function nextOrderReference(used: Iterable<string>, now = new Date()): string {
  return nextSequentialNumber(ORDER_REFERENCE_PREFIX, used, now);
}

export function nextInvoiceNumber(used: Iterable<string>, now = new Date()): string {
  return nextSequentialNumber(INVOICE_NUMBER_PREFIX, used, now);
}

/** Keep a saved value. Generate only when the current value is blank. */
export function keepOrAssign(existing: string | null | undefined, assign: () => string): string {
  return normalizeNumber(existing) || assign();
}

export function collectOrderReferences(docs: Iterable<Pick<CrmDocument, "orders"> | { orders?: Order[] }>): string[] {
  const values: string[] = [];
  for (const doc of docs) {
    for (const order of doc.orders ?? []) {
      const value = normalizeNumber(order.orderNo);
      if (value) values.push(value);
    }
  }
  return values;
}

export function collectInvoiceNumbers(docs: Iterable<Pick<CrmDocument, "orders"> | { orders?: Order[] }>): string[] {
  const values: string[] = [];
  for (const doc of docs) {
    for (const order of doc.orders ?? []) {
      const reserved = normalizeNumber(order.invoiceNo);
      if (reserved) values.push(reserved);
      const saved = normalizeNumber(order.invoice?.invoiceNumber);
      if (saved) values.push(saved);
    }
  }
  return values;
}

export function numberTaken(
  candidate: string,
  docs: Iterable<Pick<CrmDocument, "orders"> | { orders?: Order[] }>,
  kind: "order" | "invoice",
  exceptOrderId?: string,
): boolean {
  const want = normalizeNumber(candidate);
  if (!want) return false;
  for (const doc of docs) {
    for (const order of doc.orders ?? []) {
      if (exceptOrderId && order.id === exceptOrderId) continue;
      if (kind === "order" && sameNumber(order.orderNo, want)) return true;
      if (kind === "invoice" && (sameNumber(order.invoiceNo, want) || sameNumber(order.invoice?.invoiceNumber, want))) {
        return true;
      }
    }
  }
  return false;
}
