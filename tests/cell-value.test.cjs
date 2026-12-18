const assert = require("node:assert/strict");
const { test } = require("node:test");
require("ts-node").register({ transpileOnly: true, compilerOptions: { module: "CommonJS" } });
const { formatCellValue } = require("../src/utils/execution");

// Query results reach the table as JSON: booleans render as an empty cell and objects throw,
// so those two kinds are turned into text, and every other value is left to the table as it is.
test("table cell values: boolean and object values become text", () => {
  assert.equal(formatCellValue(true), "true");
  assert.equal(formatCellValue(false), "false");
  assert.equal(formatCellValue({ k: [1, "a"] }), '{"k":[1,"a"]}');
  assert.equal(formatCellValue(["a", "b"]), '["a","b"]');
  assert.equal(formatCellValue([]), "[]");
});

test("table cell values: strings, numbers and null are unchanged", () => {
  assert.equal(formatCellValue("text"), "text");
  assert.equal(formatCellValue(""), "");
  assert.equal(formatCellValue(0), 0);
  assert.equal(formatCellValue(3.5), 3.5);
  assert.equal(formatCellValue(null), null);
  assert.equal(formatCellValue(undefined), undefined);
});
