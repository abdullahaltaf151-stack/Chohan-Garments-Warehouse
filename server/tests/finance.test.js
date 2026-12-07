import test from "node:test";
import assert from "node:assert/strict";
import { escapeSearch, paymentError, purchaseBalances } from "../finance.js";

test("keeps Bill and Bilty balances separate in a purchase folder", () => {
  assert.deepEqual(purchaseBalances({
    billAmount: 50000,
    biltyAmount: 2000,
    payments: [{ type: "bill", amount: 30000 }],
  }), {
    billPaid: 30000,
    billRemaining: 20000,
    biltyPaid: 0,
    biltyRemaining: 2000,
    combinedTotal: 52000,
    combinedPaid: 30000,
    combinedRemaining: 22000,
  });
});

test("supports a purchase folder with no Bilty charge", () => {
  assert.equal(purchaseBalances({ billAmount: 10000, payments: [] }).combinedRemaining, 10000);
});

test("accepts payments up to the correct Bill or Bilty balance", () => {
  const folder = {
    billAmount: 50000,
    biltyAmount: 2000,
    payments: [{ type: "bill", amount: 30000 }],
  };
  assert.equal(paymentError(folder, "bill", 20000), "");
  assert.equal(paymentError(folder, "bilty", 2000), "");
});

test("rejects invalid and over-balance payments", () => {
  const folder = { billAmount: 50000, biltyAmount: 0, payments: [] };
  assert.equal(paymentError(folder, "other", 100), "Choose whether this payment is for the Bill or Bilty.");
  assert.equal(paymentError(folder, "bill", 0), "Enter a payment amount greater than zero.");
  assert.equal(paymentError(folder, "bill", 50001), "Payment cannot exceed the remaining balance of 50000.");
});

test("escapes user text before using it as a search expression", () => {
  const search = new RegExp(escapeSearch("A+B"));
  assert.equal(search.test("A+B"), true);
  assert.equal(search.test("AAAB"), false);
});
