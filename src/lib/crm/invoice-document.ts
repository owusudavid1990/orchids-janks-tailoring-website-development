/**
 * Builds a printable PDF of one saved order invoice.
 * Empty bank, VAT, phone, and price lines are left blank.
 */

import fs from "node:fs";
import path from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import {
  formatInvoiceMoney,
  invoiceBalance,
  invoiceLineAmount,
  invoiceTotal,
} from "./invoice.ts";
import type { InvoiceForm } from "./logic.ts";

const FONT_PATH = path.join(process.cwd(), "src/data/admin-documents/fonts/EBGaramond-Regular.ttf");
const LOGO_PATH = path.join(process.cwd(), "public/email/janks-signature-logo.png");
const PAGE = { width: 595.28, height: 841.89 };
const MARGIN = 48;
const GOLD = rgb(0.541, 0.439, 0.251);
const INK = rgb(0.12, 0.12, 0.12);
const MUTED = rgb(0.35, 0.35, 0.35);
const RULE = rgb(0.82, 0.78, 0.68);

function textForFont(font: PDFFont, value: string): string {
  let out = "";
  for (const char of value) {
    try {
      font.widthOfTextAtSize(char, 10);
      out += char;
    } catch {
      out += "?";
    }
  }
  return out;
}

function wrap(font: PDFFont, text: string, size: number, maxWidth: number): string[] {
  const words = textForFont(font, text).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];
  for (const word of words.slice(1)) {
    const next = `${current} ${word}`;
    if (font.widthOfTextAtSize(next, size) <= maxWidth) current = next;
    else {
      lines.push(current);
      current = word;
    }
  }
  lines.push(current);
  return lines;
}

function drawLines(page: PDFPage, font: PDFFont, lines: string[], x: number, y: number, size: number, color = INK, leading = size + 4): number {
  let cursor = y;
  for (const line of lines) {
    page.drawText(line, { x, y: cursor, size, font, color });
    cursor -= leading;
  }
  return cursor;
}

export async function buildInvoicePdf(form: InvoiceForm): Promise<Buffer> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const font = await pdf.embedFont(fs.readFileSync(FONT_PATH), { subset: true });
  let page = pdf.addPage([PAGE.width, PAGE.height]);
  let y = PAGE.height - MARGIN;

  const ensure = (needed: number) => {
    if (y - needed > MARGIN) return;
    page = pdf.addPage([PAGE.width, PAGE.height]);
    y = PAGE.height - MARGIN;
  };

  if (fs.existsSync(LOGO_PATH)) {
    const logo = await pdf.embedPng(fs.readFileSync(LOGO_PATH));
    const logoWidth = 132;
    const logoHeight = logoWidth * (logo.height / logo.width);
    page.drawImage(logo, {
      x: MARGIN,
      y: y - logoHeight + 10,
      width: logoWidth,
      height: logoHeight,
    });
    y -= logoHeight + 8;
  } else {
    page.drawText("JANKS TAILORING", { x: MARGIN, y, size: 11, font, color: GOLD });
    y -= 22;
  }
  page.drawText("Invoice", { x: MARGIN, y, size: 26, font, color: INK });
  const number = textForFont(font, form.invoiceNumber || "—");
  page.drawText(number, {
    x: PAGE.width - MARGIN - font.widthOfTextAtSize(number, 12),
    y: y + 6,
    size: 12,
    font,
    color: INK,
  });
  y -= 18;
  page.drawLine({ start: { x: MARGIN, y }, end: { x: PAGE.width - MARGIN, y }, thickness: 1, color: GOLD });
  y -= 28;

  const left = [
    form.businessName,
    form.companyNumber ? `Company No. ${form.companyNumber}` : "",
    form.registeredOffice,
    form.businessEmail,
    form.businessPhone,
    form.vatNumber ? `VAT ${form.vatNumber}` : "",
  ].filter(Boolean);
  const right = [
    form.customerName ? `Bill to: ${form.customerName}` : "Bill to:",
    form.email,
    form.phone,
    form.orderReference ? `Order ${form.orderReference}` : "",
    form.date ? `Date ${form.date}` : "",
  ].filter(Boolean);

  const colWidth = (PAGE.width - MARGIN * 2 - 24) / 2;
  const leftLines = left.flatMap((line) => wrap(font, line, 10, colWidth));
  const rightLines = right.flatMap((line) => wrap(font, line, 10, colWidth));
  const blockTop = y;
  drawLines(page, font, leftLines, MARGIN, blockTop, 10, INK, 14);
  drawLines(page, font, rightLines, MARGIN + colWidth + 24, blockTop, 10, INK, 14);
  y = blockTop - Math.max(leftLines.length, rightLines.length) * 14 - 18;

  const cols = {
    description: MARGIN,
    qty: 340,
    price: 400,
    amount: 490,
  };
  ensure(40);
  page.drawText("Description", { x: cols.description, y, size: 9, font, color: MUTED });
  page.drawText("Qty", { x: cols.qty, y, size: 9, font, color: MUTED });
  page.drawText("Unit price", { x: cols.price, y, size: 9, font, color: MUTED });
  page.drawText("Amount", { x: cols.amount, y, size: 9, font, color: MUTED });
  y -= 8;
  page.drawLine({ start: { x: MARGIN, y }, end: { x: PAGE.width - MARGIN, y }, thickness: 0.6, color: RULE });
  y -= 16;

  for (const item of form.lineItems) {
    const description = wrap(font, item.description || " ", 10, 270);
    const rowHeight = Math.max(18, description.length * 13);
    ensure(rowHeight + 8);
    drawLines(page, font, description, cols.description, y, 10, INK, 13);
    page.drawText(String(item.quantity), { x: cols.qty, y, size: 10, font, color: INK });
    page.drawText(textForFont(font, formatInvoiceMoney(item.unitPrice)), { x: cols.price, y, size: 10, font, color: INK });
    page.drawText(textForFont(font, formatInvoiceMoney(invoiceLineAmount(item))), { x: cols.amount, y, size: 10, font, color: INK });
    y -= rowHeight;
  }

  const total = invoiceTotal(form.lineItems);
  const paid = form.amountPaid;
  const balance = invoiceBalance(total, paid);
  y -= 8;
  page.drawLine({ start: { x: 340, y }, end: { x: PAGE.width - MARGIN, y }, thickness: 0.6, color: RULE });
  y -= 18;
  const totals: [string, string][] = [
    ["Total", formatInvoiceMoney(total)],
    ["Amount paid", formatInvoiceMoney(paid)],
    ["Balance due", formatInvoiceMoney(balance)],
  ];
  for (const [label, value] of totals) {
    ensure(18);
    page.drawText(label, { x: 340, y, size: 11, font, color: INK });
    const drawn = textForFont(font, value);
    page.drawText(drawn, { x: PAGE.width - MARGIN - font.widthOfTextAtSize(drawn, 11), y, size: 11, font, color: INK });
    y -= 16;
  }

  if (form.notes) {
    y -= 12;
    ensure(30);
    page.drawText("Notes", { x: MARGIN, y, size: 9, font, color: MUTED });
    y -= 16;
    for (const paragraph of form.notes.split("\n")) {
      const lines = wrap(font, paragraph || " ", 10, PAGE.width - MARGIN * 2);
      ensure(lines.length * 14);
      y = drawLines(page, font, lines, MARGIN, y, 10, INK, 14);
    }
  }

  const bank = [
    form.accountName ? `Account name ${form.accountName}` : "",
    form.accountNumber ? `Account number ${form.accountNumber}` : "",
    form.sortCode ? `Sort code ${form.sortCode}` : "",
    form.bankAddress ? `Bank address ${form.bankAddress}` : "",
    form.bankName,
  ].filter(Boolean);
  if (bank.length) {
    y -= 12;
    ensure(30);
    page.drawText("Payment details", { x: MARGIN, y, size: 9, font, color: MUTED });
    y -= 16;
    y = drawLines(page, font, bank.flatMap((line) => wrap(font, line, 10, PAGE.width - MARGIN * 2)), MARGIN, y, 10, INK, 14);
  }

  const bytes = await pdf.save();
  return Buffer.from(bytes);
}
