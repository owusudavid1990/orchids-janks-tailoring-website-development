import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readSharedStrings, readSheetCells, setSheetCells } from "./xlsx-patch.ts";

const SHEET = `<?xml version="1.0"?>
<worksheet><sheetData>
<row r="5"><c r="C5" t="s"><v>0</v></c><c r="D5" t="s"><v>1</v></c></row>
<row r="8"><c r="C8" t="inlineStr"><is><t>1.Fit Requirements</t></is></c></row>
</sheetData></worksheet>`;

describe("xlsx patch", () => {
  it("replaces a cell, inserts a missing one in order, and reads it back", () => {
    const patched = setSheetCells(SHEET, {
      D5: { value: "James Hart" },
      C8: { value: "B-Slim Fit(default)" },
      E57: { value: "104", numeric: true },
      B116: { value: "A. Maker" },
    });
    assert.match(patched, /<c r="D5" t="inlineStr"><is><t xml:space="preserve">James Hart<\/t><\/is><\/c>/);
    assert.match(patched, /<c r="C5"/);
    assert.match(patched, /<v>104<\/v>/);
    assert.match(patched, /<row r="116">/);
    const values = readSheetCells(patched, ["*Customer Name", ""]);
    assert.equal(values.D5, "James Hart");
    assert.equal(values.C8, "B-Slim Fit(default)");
    assert.equal(values.E57, "104");
    assert.equal(values.C5, "*Customer Name");
  });

  it("joins rich-text shared strings", () => {
    const strings = readSharedStrings("<sst><si><t>Plain</t></si><si><r><t>James</t></r><r><t> Hart</t></r></si></sst>");
    assert.deepEqual(strings, ["Plain", "James Hart"]);
  });
});
