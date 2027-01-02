const assert = require("node:assert/strict");
const { test } = require("node:test");
require("ts-node").register({ transpileOnly: true, compilerOptions: { module: "CommonJS" } });
const { getAffectedRows } = require("../src/lib/connectors/mssql");

test("returns the number of rows affected by a single statement", () => {
  assert.equal(getAffectedRows([5]), 5);
});

test("sums the rows affected by every statement in the batch", () => {
  assert.equal(getAffectedRows([5, 0, 1]), 6);
});

test("returns 0 when no statement affected any row", () => {
  assert.equal(getAffectedRows([]), 0);
});
