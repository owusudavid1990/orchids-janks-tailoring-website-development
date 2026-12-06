/**
 * Writes values into an existing .xlsx sheet without rebuilding the workbook.
 * The factory templates carry hundreds of drawings; a full rewrite would drop them.
 * Only the visible form sheet is patched. Hidden catalogue and ticket formulas stay.
 */

export interface CellUpdate {
  value: string;
  numeric?: boolean;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function cellXml(ref: string, update: CellUpdate): string {
  if (update.numeric && /^-?\d+(\.\d+)?$/.test(update.value)) {
    return `<c r="${ref}"><v>${update.value}</v></c>`;
  }
  return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(update.value)}</t></is></c>`;
}

function colIndex(cell: string): number {
  const letters = cell.replace(/[0-9]/g, "");
  let n = 0;
  for (const ch of letters) n = n * 26 + ch.charCodeAt(0) - 64;
  return n;
}

function rowNumber(cell: string): number {
  return Number(cell.replace(/[A-Z]/g, ""));
}

/** Replace or insert cells. Empty values are left untouched so section titles stay. */
export function setSheetCells(xml: string, updates: Record<string, CellUpdate>): string {
  let out = xml;
  const pending = new Map<string, string>();

  for (const [ref, update] of Object.entries(updates)) {
    if (!update.value.trim()) continue;
    const next = cellXml(ref, update);
    const pattern = new RegExp(`<c r="${ref}"(?:\\s[^>]*)?(?:/>|>[\\s\\S]*?</c>)`);
    if (pattern.test(out)) out = out.replace(pattern, next);
    else pending.set(ref, next);
  }

  for (const [ref, xmlCell] of pending) {
    const row = rowNumber(ref);
    const rowPattern = new RegExp(`<row r="${row}"([^>]*)>([\\s\\S]*?)</row>`);
    const found = out.match(rowPattern);
    if (found) {
      const inner = found[2];
      const cells = [...inner.matchAll(/<c r="([A-Z]+[0-9]+)"[\s\S]*?(?:\/>|<\/c>)/g)];
      let inserted = false;
      let rebuilt = "";
      let cursor = 0;
      const targetCol = colIndex(ref);
      for (const match of cells) {
        const existingCol = colIndex(match[1]);
        if (!inserted && existingCol > targetCol) {
          rebuilt += inner.slice(cursor, match.index) + xmlCell;
          inserted = true;
        }
        cursor = match.index ?? cursor;
      }
      rebuilt += inner.slice(cursor);
      if (!inserted) rebuilt += xmlCell;
      out = out.replace(found[0], `<row r="${row}"${found[1]}>${rebuilt}</row>`);
    } else {
      const rowXml = `<row r="${row}">${xmlCell}</row>`;
      const rows = [...out.matchAll(/<row r="(\d+)"/g)];
      const after = rows.find((match) => Number(match[1]) > row);
      if (after && after.index != null) out = out.slice(0, after.index) + rowXml + out.slice(after.index);
      else out = out.replace("</sheetData>", `${rowXml}</sheetData>`);
    }
  }

  return out;
}

export interface ReadCell {
  value: string;
  formula?: string;
}

/** Read cached cell values, resolving shared strings and inline strings. */
export function readSheetCells(xml: string, sharedStrings: string[]): Record<string, string> {
  const cells: Record<string, string> = {};
  const pattern = /<c r="([A-Z]+[0-9]+)"([^>]*)>([\s\S]*?)<\/c>/g;
  for (const match of xml.matchAll(pattern)) {
    const ref = match[1];
    const attrs = match[2];
    const inner = match[3];
    const type = / t="([^"]+)"/.exec(attrs)?.[1] ?? "";
    if (type === "inlineStr") {
      cells[ref] = decodeXml([...inner.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((m) => m[1]).join(""));
      continue;
    }
    const raw = /<v>([\s\S]*?)<\/v>/.exec(inner)?.[1];
    if (raw == null) continue;
    if (type === "s") cells[ref] = sharedStrings[Number(raw)] ?? "";
    else cells[ref] = decodeXml(raw);
  }
  return cells;
}

export function readSharedStrings(xml: string): string[] {
  const strings: string[] = [];
  for (const si of xml.matchAll(/<si>([\s\S]*?)<\/si>/g)) {
    strings.push(decodeXml([...si[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((m) => m[1]).join("")));
  }
  return strings;
}

function decodeXml(value: string): string {
  return value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&");
}
