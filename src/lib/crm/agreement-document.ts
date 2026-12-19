/**
 * Writes the six section 01 party lines into a copy of the approved agreement.
 * The template files are not modified. Empty lines are left blank.
 */

import fs from "node:fs";
import path from "node:path";
import JSZip from "jszip";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { AGREEMENT_FORM_FIELDS, type AgreementForm } from "./logic.ts";

const FONT_PATH = path.join(process.cwd(), "src/data/admin-documents/fonts/EBGaramond-Regular.ttf");

/**
 * Blank value cells on page 1 of the approved PDF, measured from the parties table.
 * x/y is the text baseline, aligned with the printed label. maxWidth stays inside the cell.
 */
const PDF_SLOTS: Record<keyof AgreementForm, { x: number; y: number; maxWidth: number }> = {
  reference: { x: 181.35, y: 589.04, maxWidth: 118 },
  date: { x: 413.65, y: 589.04, maxWidth: 121 },
  customerName: { x: 181.35, y: 568.99, maxWidth: 118 },
  phone: { x: 413.65, y: 568.99, maxWidth: 121 },
  email: { x: 181.35, y: 548.94, maxWidth: 118 },
  consultationDate: { x: 413.65, y: 548.94, maxWidth: 121 },
};

/** Usable width of a party value cell in the Word table, in points, inside the cell margins. */
const WORD_VALUE_WIDTH = 112;

const VALUE_COLOR = rgb(31 / 255, 31 / 255, 31 / 255);

function escapeXml(value: string): string {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function decodeXml(value: string): string {
  return value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

function cellAfterLabel(xml: string, label: string, which = 0): { start: number; end: number } | null {
  const marker = `<w:t>${label}</w:t>`;
  let from = 0;
  for (let seen = 0; seen <= which; seen++) {
    const at = xml.indexOf(marker, from);
    if (at < 0) return null;
    if (seen === which) {
      const cellEnd = xml.indexOf("</w:tc>", at);
      const start = xml.indexOf("<w:tc>", cellEnd);
      const end = start < 0 ? -1 : xml.indexOf("</w:tc>", start);
      if (start < 0 || end < 0) return null;
      return { start, end };
    }
    from = at + marker.length;
  }
  return null;
}

function fontSizeFor(font: PDFFont, text: string, maxWidth: number): number {
  let size = 10.5;
  while (size > 7 && font.widthOfTextAtSize(text, size) > maxWidth) size -= 0.25;
  return size;
}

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

async function embedFont(pdf: PDFDocument): Promise<PDFFont> {
  pdf.registerFontkit(fontkit);
  return pdf.embedFont(fs.readFileSync(FONT_PATH), { subset: true });
}

function drawSlot(page: PDFPage, font: PDFFont, text: string, slot: { x: number; y: number; maxWidth: number }) {
  const value = textForFont(font, text).trim();
  if (!value) return;
  const size = fontSizeFor(font, value, slot.maxWidth);
  page.drawText(value, { x: slot.x, y: slot.y, size, font, color: VALUE_COLOR });
}

/** Party lines drawn onto a copy of the approved PDF. Other pages and artwork stay. */
export async function fillAgreementPdf(template: Buffer, form: AgreementForm): Promise<Buffer> {
  const pdf = await PDFDocument.load(template, { updateMetadata: false });
  const page = pdf.getPages()[0];
  if (!page) throw new Error("Agreement PDF has no pages");
  const font = await embedFont(pdf);
  for (const field of AGREEMENT_FORM_FIELDS) {
    drawSlot(page, font, form[field.key], PDF_SLOTS[field.key]);
  }
  return Buffer.from(await pdf.save({ useObjectStreams: false }));
}

function valueRun(text: string, halfPoints: number): string {
  return `<w:r><w:rPr><w:rFonts w:ascii="EB Garamond" w:hAnsi="EB Garamond" w:cs="EB Garamond" w:eastAsia="EB Garamond"/><w:b w:val="0"/><w:i w:val="0"/><w:color w:val="1F1F1F"/><w:sz w:val="${halfPoints}"/><w:szCs w:val="${halfPoints}"/></w:rPr><w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r>`;
}

/**
 * Inserts one party line into the blank cell after its label.
 * The first "Date" is the parties date. Later signature dates are left alone.
 * An empty value leaves the cell blank. noWrap keeps a fitting line from stretching the row.
 */
export function fillAgreementCell(xml: string, label: string, value: string, halfPoints = 21, noWrap = true): string {
  const found = cellAfterLabel(xml, label, 0);
  if (!found) throw new Error(`Agreement template is missing “${label}”`);
  let cell = xml.slice(found.start, found.end);
  if (/<w:t[ >]/.test(cell)) throw new Error(`Agreement template value for “${label}” is not blank`);
  const text = value.trim();
  if (!text) return xml;
  const paraEnd = cell.indexOf("</w:p>");
  if (paraEnd < 0) throw new Error(`Agreement template has no paragraph for “${label}”`);
  cell = `${cell.slice(0, paraEnd)}${valueRun(text, halfPoints)}${cell.slice(paraEnd)}`;
  if (noWrap && !cell.includes("<w:noWrap")) cell = cell.replace("</w:tcPr>", "<w:noWrap/></w:tcPr>");
  return xml.slice(0, found.start) + cell + xml.slice(found.end);
}

/** Texts in the value cells that follow each copy of a label. Blank cells are "". */
export function agreementValueCells(xml: string, label: string): string[] {
  const values: string[] = [];
  for (let which = 0; ; which++) {
    const found = cellAfterLabel(xml, label, which);
    if (!found) break;
    const cell = xml.slice(found.start, found.end);
    const text = [...cell.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g)].map((match) => decodeXml(match[1])).join("");
    values.push(text);
  }
  return values;
}

/** Party lines written into a copy of the approved Word file. The logo and wording stay. */
export async function fillAgreementDocx(template: Buffer, form: AgreementForm): Promise<Buffer> {
  const measure = await PDFDocument.create();
  const font = await embedFont(measure);
  const zip = await JSZip.loadAsync(template);
  const file = zip.file("word/document.xml");
  if (!file) throw new Error("Agreement Word file has no document");
  let next = await file.async("string");
  for (const field of AGREEMENT_FORM_FIELDS) {
    const value = form[field.key].trim();
    let halfPoints = 21;
    let noWrap = true;
    if (value) {
      const size = fontSizeFor(font, value, WORD_VALUE_WIDTH);
      halfPoints = Math.max(14, Math.round(size * 2));
      noWrap = font.widthOfTextAtSize(value, halfPoints / 2) <= WORD_VALUE_WIDTH + 0.5;
    }
    next = fillAgreementCell(next, field.label, value, halfPoints, noWrap);
  }
  zip.file("word/document.xml", next);
  return Buffer.from(await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
}
