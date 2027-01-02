const assert = require("node:assert/strict");
const { test } = require("node:test");
require("ts-node").register({ transpileOnly: true, compilerOptions: { module: "CommonJS" } });
const { quoteIdentifier } = require("../src/lib/connectors/mssql");

test("wraps a database name in brackets", () => {
  assert.equal(quoteIdentifier("sales"), "[sales]");
});

test("keeps hyphens and spaces inside the brackets", () => {
  assert.equal(quoteIdentifier("my-db"), "[my-db]");
  assert.equal(quoteIdentifier("Sales Data"), "[Sales Data]");
});

test("escapes closing brackets", () => {
  assert.equal(quoteIdentifier("a]b"), "[a]]b]");
});
