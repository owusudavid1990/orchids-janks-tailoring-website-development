import fs from "node:fs";
import path from "node:path";
import JSZip from "jszip";
import {
  formMap,
  measurementCells,
  styleFields,
  bodyFields,
  type CrmField,
} from "@/lib/crm/catalogue";
import { normLabel, styleList, type Order, type OrderType } from "@/lib/crm/logic";
import { readSharedStrings, readSheetCells, setSheetCells, type CellUpdate } from "@/lib/crm/xlsx-patch";

const FILES: Record<OrderType, string> = {
  suit: "suit.xlsx",
  shirt: "shirt.xlsx",
  coat: "coat.xlsx",
};

function templatePath(type: OrderType): string {
  return path.join(process.cwd(), "src/data/crm/templates", FILES[type]);
}

export interface WorkbookClient {
  name: string;
  height: string;
  weight: string;
  customerCode?: string;
  gender?: string;
}

const NUMERIC_HEADER = new Set([
  "height", "weight", "jacketQty", "pantsQty", "vestQty", "quantity", "collarLength",
]);

function matchOption(field: CrmField, raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const wanted = normLabel(trimmed);
  const hit = field.options.find((option) => option.value === trimmed || normLabel(option.value) === wanted);
  return hit?.value ?? null;
}

export function updatesForOrder(order: Order, client: WorkbookClient): Record<string, CellUpdate> {
  const form = formMap(order.type);
  const updates: Record<string, CellUpdate> = {};
  const put = (cell: string | undefined, value: string | number | null | undefined, numeric = false) => {
    if (!cell || value == null || String(value).trim() === "") return;
    updates[cell] = { value: String(value), numeric };
  };

  for (const [key, cell] of Object.entries(form.header)) {
    if (key === "name") put(cell, client.name);
    else if (key === "height") put(cell, client.height, true);
    else if (key === "weight") put(cell, client.weight, true);
    else if (key === "customerCode") put(cell, client.customerCode || order.header.customerCode);
    else if (key === "gender") put(cell, client.gender);
    else if (key === "orderDate") put(cell, order.orderDate);
    else if (key === "deliveryDate") put(cell, order.deliveryDate);
    else if (key === "orderNo") put(cell, order.orderNo);
    else put(cell, order.header[key], NUMERIC_HEADER.has(key));
  }

  for (const field of styleFields(order.type)) {
    if (!field.cell) continue;
    const values = styleList(order.style[field.id]);
    if (values.length === 0) continue;
    put(field.cell, field.multi ? values.join(" + ") : values[0]);
  }

  for (const [group, points] of Object.entries(measurementCells(order.type))) {
    const block = order.measurements[group];
    if (!block) continue;
    for (const point of points) {
      const stored = block.points.find((item) => item.part === point.part);
      put(point.body, stored?.body, true);
      put(point.finished, stored?.finished, true);
    }
  }

  const shapeFields = order.type === "shirt" ? [] : bodyFields(order.type);
  for (const field of shapeFields) {
    put(field.cell ?? undefined, order.bodyShape[field.id] || undefined);
  }

  put(form.monogram.content, order.monogram.content);
  put(form.monogram.color, order.monogram.color);
  put(form.monogram.font, order.monogram.font);
  put(form.monogram.position, order.monogram.position);

  if (order.specialRequirements && form.special[0]) put(form.special[0], order.specialRequirements);
  for (const [role, cell] of Object.entries(form.signOff)) {
    put(cell, order.signOff[role]?.name);
  }
  return updates;
}

export async function exportOrderWorkbook(order: Order, client: WorkbookClient): Promise<Buffer> {
  const zip = await JSZip.loadAsync(fs.readFileSync(templatePath(order.type)));
  const sheetPath = "xl/worksheets/sheet1.xml";
  const file = zip.file(sheetPath);
  if (!file) throw new Error("The factory template is missing its order form.");
  const xml = await file.async("string");
  zip.file(sheetPath, setSheetCells(xml, updatesForOrder(order, client)));
  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}

export interface ImportedOrder {
  type: OrderType;
  name: string;
  height: string;
  weight: string;
  customerCode: string;
  gender: string;
  orderNo: string;
  orderDate: string;
  deliveryDate: string;
  header: Record<string, string>;
  style: Record<string, string | string[]>;
  measurements: Order["measurements"];
  bodyShape: Record<string, string>;
  monogram: Order["monogram"];
  specialRequirements: string;
  signOff: Order["signOff"];
}

async function sheetCells(zip: JSZip): Promise<Record<string, string>> {
  const sheet = await zip.file("xl/worksheets/sheet1.xml")?.async("string");
  if (!sheet) throw new Error("That workbook has no order form.");
  const shared = await zip.file("xl/sharedStrings.xml")?.async("string");
  return readSheetCells(sheet, shared ? readSharedStrings(shared) : []);
}

export async function detectWorkbookType(buffer: Buffer): Promise<OrderType> {
  const zip = await JSZip.loadAsync(buffer);
  const workbook = await zip.file("xl/workbook.xml")?.async("string");
  if (!workbook) throw new Error("That file is not an Excel workbook.");
  if (/name="SH"/.test(workbook)) return "shirt";
  const sheet = await zip.file("xl/worksheets/sheet1.xml")?.async("string");
  const shared = await zip.file("xl/sharedStrings.xml")?.async("string");
  const text = `${sheet ?? ""} ${shared ?? ""}`;
  if (/COAT\/TAILCOAT/i.test(text)) return "coat";
  return "suit";
}

export async function importOrderWorkbook(buffer: Buffer, type?: OrderType): Promise<ImportedOrder> {
  const detected = type ?? await detectWorkbookType(buffer);
  const zip = await JSZip.loadAsync(buffer);
  const cells = await sheetCells(zip);
  const form = formMap(detected);
  const read = (cell?: string) => (cell ? (cells[cell] ?? "").trim() : "");

  const header: Record<string, string> = {};
  let name = "";
  let height = "";
  let weight = "";
  let customerCode = "";
  let gender = "";
  let orderNo = "";
  let orderDate = "";
  let deliveryDate = "";
  for (const [key, cell] of Object.entries(form.header)) {
    const value = read(cell);
    if (!value) continue;
    if (key === "name") name = value;
    else if (key === "height") height = value;
    else if (key === "weight") weight = value;
    else if (key === "customerCode") customerCode = value;
    else if (key === "gender") gender = value;
    else if (key === "orderNo") orderNo = value;
    else if (key === "orderDate") orderDate = value;
    else if (key === "deliveryDate") deliveryDate = value;
    else header[key] = value;
  }

  const style: Record<string, string | string[]> = {};
  for (const field of styleFields(detected)) {
    const raw = read(field.cell ?? undefined);
    if (!raw) continue;
    if (field.multi) {
      const parts = raw.split(/\s+\+\s+|\s+\/\s+/).map((part) => matchOption(field, part)).filter((part): part is string => Boolean(part));
      if (parts.length) style[field.id] = parts;
      continue;
    }
    const matched = matchOption(field, raw);
    if (matched) style[field.id] = matched;
  }

  const measurements: Order["measurements"] = {};
  for (const [group, points] of Object.entries(measurementCells(detected))) {
    measurements[group] = {
      unit: "cm",
      specialRequirements: "",
      points: points.map((point) => ({
        part: point.part,
        body: numberOrNull(read(point.body)),
        finished: numberOrNull(read(point.finished)),
      })),
    };
  }

  const bodyShape: Record<string, string> = {};
  if (detected !== "shirt") {
    for (const field of bodyFields(detected)) {
      const matched = matchOption(field, read(field.cell ?? undefined));
      if (matched) bodyShape[field.id] = matched;
    }
  }

  const signOff = {
    formMaker: { name: "", date: "" },
    reviewTailor: { name: "", date: "" },
    patternDesigner: { name: "", date: "" },
    merchandiser: { name: "", date: "" },
    qualityInspector: { name: "", date: "" },
    warehouseKeeper: { name: "", date: "" },
  };
  for (const role of Object.keys(signOff) as (keyof typeof signOff)[]) {
    signOff[role].name = read(form.signOff[role]);
  }

  return {
    type: detected,
    name,
    height,
    weight,
    customerCode,
    gender,
    orderNo,
    orderDate,
    deliveryDate,
    header,
    style,
    measurements,
    bodyShape,
    monogram: {
      content: read(form.monogram.content),
      color: read(form.monogram.color),
      font: read(form.monogram.font),
      position: read(form.monogram.position),
    },
    specialRequirements: form.special.map((cell) => read(cell)).filter(Boolean).join("\n"),
    signOff,
  };
}

function numberOrNull(value: string): number | null {
  if (!value) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}
