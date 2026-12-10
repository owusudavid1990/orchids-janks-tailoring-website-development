import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

const root = path.join(import.meta.dirname, "../../..");
const catalogue = JSON.parse(fs.readFileSync(path.join(root, "src/data/crm/catalogue.json"), "utf8"));
const manifest = JSON.parse(fs.readFileSync(path.join(root, "src/data/crm-illustrations/manifest.json"), "utf8"));

function optionsOf(book: string, group: string) {
  return catalogue[book][group] as { id: string; options: { value: string }[] }[];
}

describe("JANKS illustrations cover every order-page picture", () => {
  it("gives every style and body option exactly one drawing", () => {
    const families: [string, string][] = [
      ["suit", "jacket"], ["suit", "trousers"], ["suit", "vest"], ["suit", "bodyShape"],
      ["shirt", "shirt"], ["coat", "jacket"], ["coat", "bodyShape"],
    ];
    const missing: string[] = [];
    const seen = new Set<string>();
    for (const [book, group] of families) {
      for (const field of optionsOf(book, group)) {
        for (const option of field.options) {
          const key = `${book}|${field.id}|${option.value}`;
          const file = manifest.options[key];
          if (!file) missing.push(`missing ${key}`);
          else seen.add(file);
        }
      }
    }
    assert.deepEqual(missing, []);
    assert.equal(seen.size > 0, true);
  });

  it("gives every measurement its own drawing and leaves no file unused", () => {
    const groups: [string, string, string][] = [
      ["suit", "jacket", "jacket"],
      ["suit", "trousers", "trouser"],
      ["suit", "vest", "vest"],
      ["shirt", "shirt", "shirt"],
      ["coat", "coat", "coat"],
    ];
    for (const [book, group, garment] of groups) {
      for (const point of catalogue.form[book].measurements[group]) {
        const file = manifest.measurements[`${garment}|${point.part}`];
        assert.ok(file, `${garment} ${point.part}`);
        assert.equal(fs.existsSync(path.join(root, "src/data/crm-illustrations", file)), true);
      }
    }
    const referenced = new Set<string>([
      ...Object.values(manifest.options as Record<string, string>),
      ...Object.values(manifest.measurements as Record<string, string>),
      ...Object.values(manifest.galleries as Record<string, string>),
    ]);
    const files: string[] = [];
    const walk = (dir: string, prefix: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
        if (entry.isDirectory()) walk(path.join(dir, entry.name), rel);
        else if (entry.name.endsWith(".svg")) files.push(rel);
      }
    };
    walk(path.join(root, "src/data/crm-illustrations"), "");
    const orphans = files.filter((file) => !referenced.has(file));
    assert.deepEqual(orphans, []);
  });

  it("keeps a plain-English note for every drawing", () => {
    const captions = manifest.captions as Record<string, string>;
    const files = [
      ...Object.values(manifest.options as Record<string, string>),
      ...Object.values(manifest.measurements as Record<string, string>),
      ...Object.values(manifest.galleries as Record<string, string>),
    ];
    const missing = files.filter((file) => !captions[file] || captions[file].trim().length < 12);
    assert.deepEqual(missing, []);
  });

  it("does not point the order pages at factory drawings", () => {
    const files = [
      "src/components/admin/crm/OrderEditor.tsx",
      "src/components/admin/crm/pieces.tsx",
      "src/components/admin/crm/PrintViews.tsx",
      "src/app/admin/clients/[id]/page.tsx",
      "src/app/admin/clients/[id]/orders/[orderId]/page.tsx",
    ];
    for (const file of files) {
      const source = fs.readFileSync(path.join(root, file), "utf8");
      assert.equal(source.includes("crm-images"), false, file);
      assert.equal(source.includes("style-reference"), false, file);
    }
    const editor = fs.readFileSync(path.join(root, "src/components/admin/crm/OrderEditor.tsx"), "utf8");
    assert.equal(editor.includes("catalogueImageUrl"), true);
    assert.equal(editor.includes(".png"), false);
  });
});
