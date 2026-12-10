import raw from "@/data/crm/catalogue.json";
import pictures from "@/data/crm-illustrations/manifest.json";
import type { OrderType } from "@/lib/crm/logic";

export interface CrmOption {
  value: string;
  label: string;
  letter: string;
  isDefault: boolean;
  extraCharge: boolean;
  specialDesign: boolean;
  image: string | null;
  zh: string | null;
  note?: string | null;
}

export interface CrmField {
  id: string;
  label: string;
  group: string;
  sheet: string;
  cell: string | null;
  multi: boolean;
  advanced: boolean;
  optional: boolean;
  options: CrmOption[];
}

export interface MeasurementCell {
  part: string;
  body: string;
  finished: string;
}

interface FormMap {
  header: Record<string, string>;
  measurements: Record<string, MeasurementCell[]>;
  bodyShapeCells: [string, string][];
  monogram: Record<string, string>;
  special: string[];
  signOff: Record<string, string>;
  sheet: string;
}

interface GalleryItem {
  label: string;
  image: string;
}

interface CatalogueFile {
  suit: { jacket: CrmField[]; trousers: CrmField[]; vest: CrmField[]; bodyShape: CrmField[] };
  shirt: { shirt: CrmField[] };
  coat: { jacket: CrmField[]; bodyShape: CrmField[] };
  galleries: {
    vest: GalleryItem[];
    coatFront: GalleryItem[];
    coatBack: GalleryItem[];
    fonts: { suit: string[]; shirt: string[]; coat: string[] };
  };
  patternAdjustments: { row: number; id: string; field_zh: string; purpose_zh: string | null; options: string[] }[];
  quantities: string[];
  form: Record<OrderType, FormMap>;
}

const catalogue = raw as unknown as CatalogueFile;
const art = pictures as {
  options: Record<string, string>;
  measurements: Record<string, string>;
  galleries: Record<string, string>;
  captions?: Record<string, string>;
};

/** Factory worksheet paths are ignored. Every card uses the JANKS drawing. */
function withIllustrations(type: OrderType, fields: CrmField[]): CrmField[] {
  return fields.map((field) => ({
    ...field,
    options: field.options.map((option) => ({
      ...option,
      image: art.options[`${type}|${field.id}|${option.value}`] ?? null,
      note: art.captions?.[art.options[`${type}|${field.id}|${option.value}`] ?? ""] ?? null,
    })),
  }));
}

export function formMap(type: OrderType): FormMap {
  return catalogue.form[type];
}

export function styleFields(type: OrderType): CrmField[] {
  const fields = type === "suit"
    ? [...catalogue.suit.jacket, ...catalogue.suit.trousers, ...catalogue.suit.vest]
    : type === "shirt"
      ? catalogue.shirt.shirt
      : catalogue.coat.jacket;
  return withIllustrations(type, fields.filter((field) => !field.optional));
}

export function garmentFields(type: OrderType, group: string): CrmField[] {
  if (type === "suit" && group === "jacket") return withIllustrations("suit", catalogue.suit.jacket);
  if (type === "suit" && group === "trousers") return withIllustrations("suit", catalogue.suit.trousers);
  if (type === "suit" && group === "vest") return withIllustrations("suit", catalogue.suit.vest);
  if (type === "coat") return withIllustrations("coat", catalogue.coat.jacket);
  return withIllustrations("shirt", catalogue.shirt.shirt.filter((field) => !field.optional));
}

export function bodyFields(type: OrderType): CrmField[] {
  if (type === "coat") return withIllustrations("coat", catalogue.coat.bodyShape);
  if (type === "shirt") return withIllustrations("shirt", catalogue.shirt.shirt.filter((field) => field.optional));
  return withIllustrations("suit", catalogue.suit.bodyShape);
}

export function measurementParts(type: OrderType): Record<string, string[]> {
  const groups = catalogue.form[type].measurements;
  return Object.fromEntries(Object.entries(groups).map(([group, points]) => [group, points.map((point) => point.part)]));
}

export function measurementCells(type: OrderType): Record<string, MeasurementCell[]> {
  return catalogue.form[type].measurements;
}

export function galleries() {
  const source = catalogue.galleries;
  const paint = (kind: string, items: { label: string; image: string }[]) =>
    items.map((item) => {
      const image = art.galleries[`${kind}|${item.label}`] ?? "";
      return { ...item, image, note: art.captions?.[image] ?? null };
    });
  return {
    vest: paint("vest", source.vest),
    coatFront: paint("coatFront", source.coatFront),
    coatBack: paint("coatBack", source.coatBack),
    fonts: { suit: [] as string[], shirt: [] as string[], coat: [] as string[] },
  };
}

export function measurementIllustration(group: string, part: string): string | null {
  const garment = group === "trousers" ? "trouser" : group;
  return art.measurements[`${garment}|${part}`] ?? null;
}

export function illustrationNote(relPath: string | null | undefined): string | null {
  if (!relPath) return null;
  return art.captions?.[relPath] ?? null;
}

export function patternAdjustments() {
  return catalogue.patternAdjustments;
}

export function quantityChoices(): string[] {
  const list = catalogue.quantities?.length ? catalogue.quantities : ["1", "2", "3", "4", "5", "6"];
  return list.map(String);
}

export function isMonogramField(id: string): boolean {
  return /monogram|font/i.test(id);
}

export function findOption(field: CrmField, value: string): CrmOption | undefined {
  return field.options.find((option) => option.value === value);
}

export function catalogueImageUrl(relPath: string): string {
  return `/api/admin/crm/illustrations/${relPath.split("/").map(encodeURIComponent).join("/")}`;
}

export function galleryLabel(label: string): string {
  const cleaned = label.replace(/\s+/g, " ").trim();
  const match = cleaned.match(/^style\s*([0-9]+|[A-K])$/i);
  return match ? `Style ${match[1].toUpperCase()}` : cleaned;
}
