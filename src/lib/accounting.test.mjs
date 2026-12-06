import test from "node:test";
import assert from "node:assert/strict";
import { purchaseTotals } from "./accounting.js";

test("keeps Bill and Bilty balances separate",()=>{
  assert.deepEqual(purchaseTotals(50000,2000,30000,0),{
    billRemaining:20000,
    biltyRemaining:2000,
    combinedTotal:52000,
    combinedPaid:30000,
    combinedRemaining:22000,
  });
});

test("treats missing Bilty as zero",()=>{
  assert.equal(purchaseTotals(10000,0,10000,0).combinedRemaining,0);
});

test("does not create negative balances",()=>{
  assert.equal(purchaseTotals(1000,500,1500,500).combinedRemaining,0);
});
