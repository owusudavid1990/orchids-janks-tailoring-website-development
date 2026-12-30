import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  clipAtWordOrSentence,
  decodeHtmlEntities,
  htmlToPlainText,
  productPlainDescription,
} from "./product-meta.ts";

describe("product metadata text", () => {
  it("decodes encoded ampersands to a plain ampersand", () => {
    assert.equal(decodeHtmlEntities("Navy Blue &amp; Yellow Stripe Tie"), "Navy Blue & Yellow Stripe Tie");
    assert.equal(decodeHtmlEntities("Navy Blue &amp;amp; Yellow Stripe Tie"), "Navy Blue & Yellow Stripe Tie");
  });

  it("keeps a space between an opening line and the following paragraph", () => {
    assert.equal(
      htmlToPlainText("<p>Polyester blend. Water resistant Black Twill Tie</p><p>Elevate your formal wardrobe</p>"),
      "Polyester blend. Water resistant Black Twill Tie Elevate your formal wardrobe",
    );
  });

  it("clips descriptions at a complete word or sentence", () => {
    const text =
      "Elevate your formal wear with this striking Navy Blue & Yellow Stripe Tie. The bold horizontal stripes create a sophisticated contrast that pairs effortlessly with crisp white shirts.";
    const clipped = clipAtWordOrSentence(text, 160);
    assert.equal(clipped.endsWith("effortless"), false);
    assert.equal(/\w$/.test(clipped) || /[.!?]$/.test(clipped), true);
    assert.equal(clipped.includes("Navy Blue & Yellow"), true);
    assert.ok(clipped.length <= 160);
    assert.equal(clipped.endsWith("Tie."), true);
  });

  it("builds a fallback description when HTML is missing", () => {
    assert.equal(
      productPlainDescription(undefined, "Navy Tie by JANKS Tailoring.", 160),
      "Navy Tie by JANKS Tailoring.",
    );
  });
});
