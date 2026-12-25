import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { decimalFieldValue, isDecimalDraft, normalizeOrderNumbers, parseDecimal, persistDecimal } from "./decimal.ts";
import { roundMoney } from "./logic.ts";

describe("decimal entry", () => {
  it("keeps a trailing point as a draft and parses finished figures", () => {
    assert.equal(isDecimalDraft("12."), true);
    assert.equal(isDecimalDraft("0.75"), true);
    assert.equal(isDecimalDraft("1670.50"), true);
    assert.equal(isDecimalDraft("12.5.1"), false);
    assert.equal(parseDecimal("12."), null);
    assert.equal(parseDecimal("12.", true), 12);
    assert.equal(parseDecimal("12.5"), 12.5);
    assert.equal(parseDecimal("0.75"), 0.75);
    assert.equal(parseDecimal("1670.50"), 1670.5);
    assert.equal(parseDecimal("12,5"), 12.5);
    assert.equal(parseDecimal(""), null);
    assert.equal(parseDecimal(98.25), 98.25);
  });

  it("stores money and measurements without rounding to whole numbers", () => {
    assert.equal(persistDecimal("1670.50", "money"), 1670.5);
    assert.equal(persistDecimal("0.75", "money"), 0.75);
    assert.equal(persistDecimal("98.25", "measure"), 98.25);
    assert.equal(persistDecimal("1.5", "quantity"), 1.5);
    assert.equal(roundMoney(1670.5 - 800.25), 870.25);
    assert.equal(decimalFieldValue(12.5), "12.5");
    assert.equal(decimalFieldValue(null), "");
  });

  it("keeps decimal payments and measurements when an order is saved", () => {
    const order = normalizeOrderNumbers({
      payment: { price: 1670.5, deposit: 800.25 },
      measurements: { jacket: { points: [{ body: 98.25, finished: 104.5 }] } },
    });
    assert.equal(order.payment.price, 1670.5);
    assert.equal(order.payment.deposit, 800.25);
    assert.equal(order.measurements.jacket.points[0].body, 98.25);
    assert.equal(order.measurements.jacket.points[0].finished, 104.5);
  });
});
