import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

const root = path.join(import.meta.dirname, "../../..");
const catalogue = JSON.parse(fs.readFileSync(path.join(root, "src/data/crm/catalogue.json"), "utf8"));
const approved = JSON.parse(fs.readFileSync(path.join(root, "src/data/crm-webp/manifest.json"), "utf8")) as {
  entries: { garment: string; slug: string; image: string | null; definition: string; field: string }[];
  byCatalogueKey: Record<string, { garment: string; slug: string }>;
};

function optionsOf(book: string, group: string) {
  return catalogue[book][group] as { id: string; options: { value: string }[] }[];
}

function picture(section: string, key: string) {
  const hit = approved.byCatalogueKey[`${section}|${key}`];
  if (!hit) return null;
  return approved.entries.find((entry) => entry.garment === hit.garment && entry.slug === hit.slug) ?? null;
}

describe("JANKS illustrations cover every order-page picture", () => {
  it("keeps the approved drawings out of the public site", () => {
    assert.equal(fs.existsSync(path.join(root, "public/crm-illustrations")), false);
  });

  it("gives every style and body option an approved drawing or a text sample", () => {
    const families: [string, string][] = [
      ["suit", "jacket"], ["suit", "trousers"], ["suit", "vest"], ["suit", "bodyShape"],
      ["shirt", "shirt"], ["coat", "jacket"], ["coat", "bodyShape"],
    ];
    const missing: string[] = [];
    for (const [book, group] of families) {
      for (const field of optionsOf(book, group)) {
        for (const option of field.options) {
          const key = `${book}|${field.id}|${option.value}`;
          const entry = picture("options", key);
          if (!entry) missing.push(key);
          else if (entry.image) {
            const file = path.join(root, "src/data/crm-webp", entry.garment, `${entry.slug}.webp`);
            if (!fs.existsSync(file)) missing.push(`file ${key}`);
          }
        }
      }
    }
    assert.deepEqual(missing, []);
  });

  it("gives every measurement and plate an approved image and a definition", () => {
    const groups: [string, string, string][] = [
      ["suit", "jacket", "jacket"],
      ["suit", "trousers", "trouser"],
      ["suit", "vest", "vest"],
      ["shirt", "shirt", "shirt"],
      ["coat", "coat", "coat"],
    ];
    for (const [book, group, garment] of groups) {
      for (const point of catalogue.form[book].measurements[group]) {
        const entry = picture("measurements", `${garment}|${point.part}`);
        assert.ok(entry?.image, `${garment} ${point.part}`);
        assert.ok(entry.definition.trim().length > 12);
        assert.equal(fs.existsSync(path.join(root, "src/data/crm-webp", entry.garment, `${entry.slug}.webp`)), true);
      }
    }
    for (const [kind, items] of [
      ["vest", catalogue.galleries.vest],
      ["coatFront", catalogue.galleries.coatFront],
      ["coatBack", catalogue.galleries.coatBack],
    ] as const) {
      for (const item of items) {
        const entry = picture("galleries", `${kind}|${item.label}`);
        assert.ok(entry?.image, `${kind} ${item.label}`);
      }
    }
  });

  it("leaves monogram fonts as text samples", () => {
    const fonts = approved.entries.filter((entry) => /font/i.test(entry.field));
    assert.equal(fonts.length, 40);
    assert.deepEqual(fonts.filter((entry) => entry.image), []);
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
