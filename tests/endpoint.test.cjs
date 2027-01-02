const assert = require("node:assert/strict");
const { test } = require("node:test");
require("ts-node").register({ transpileOnly: true, compilerOptions: { module: "CommonJS" } });
const { getChatCompletionsUrl } = require("../src/utils/openai");

const urlOf = (endpoint) => getChatCompletionsUrl(endpoint).toString();

test("endpoints without a base path use /v1/chat/completions", () => {
  assert.equal(urlOf("https://api.openai.com"), "https://api.openai.com/v1/chat/completions");
  assert.equal(urlOf("https://api.openai.com/"), "https://api.openai.com/v1/chat/completions");
  assert.equal(urlOf("http://localhost:11434"), "http://localhost:11434/v1/chat/completions");
});

test("a path in front of /v1 is kept", () => {
  for (const endpoint of [
    "https://openrouter.ai/api/v1",
    "https://openrouter.ai/api/v1/",
    "https://openrouter.ai/api/v1/chat/completions",
  ]) {
    assert.equal(urlOf(endpoint), "https://openrouter.ai/api/v1/chat/completions");
  }
  assert.equal(urlOf("https://api.openai.com/v1"), "https://api.openai.com/v1/chat/completions");
});

test("paths that do not end in /v1 keep their existing behavior", () => {
  assert.equal(urlOf("https://example.com/foo"), "https://example.com/v1/chat/completions");
  assert.equal(urlOf("https://example.com/foov1"), "https://example.com/v1/chat/completions");
});
