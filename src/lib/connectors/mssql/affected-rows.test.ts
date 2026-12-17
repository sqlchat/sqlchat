import assert from "node:assert/strict";
import { test } from "node:test";
import { getAffectedRows } from "./index";

test("returns the number of rows affected by a single statement", () => {
  assert.equal(getAffectedRows([5]), 5);
});

test("sums the rows affected by every statement in the batch", () => {
  assert.equal(getAffectedRows([5, 0, 1]), 6);
});

test("returns 0 when no statement affected any row", () => {
  assert.equal(getAffectedRows([]), 0);
});
