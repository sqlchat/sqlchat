import assert from "node:assert/strict";
import { test } from "node:test";
import { quoteIdentifier } from "./index";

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
