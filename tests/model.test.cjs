const assert = require("node:assert/strict");
const { test } = require("node:test");
require("ts-node").register({ transpileOnly: true, compilerOptions: { module: "CommonJS" } });
const { DEFAULT_MODEL_NAME, getModel, models, resolveModelName } = require("../src/utils/model");

test("default model is GPT-5.6 Terra and retired OpenAI models are not listed", () => {
  assert.equal(DEFAULT_MODEL_NAME, "gpt-5.6-terra");
  assert.equal(getModel("").name, "gpt-5.6-terra");
  assert.equal(getModel("").cost_per_call, 5);

  const names = models.map((model) => model.name);
  assert.ok(names.includes("gpt-5.6-terra"));
  assert.ok(names.includes("gpt-5.6-sol"));
  for (const retired of ["gpt-3.5-turbo", "gpt-4", "gpt-4-turbo"]) {
    assert.ok(!names.includes(retired), `${retired} should not be listed`);
  }
});

test("legacy saved OpenAI model IDs map to active replacements", () => {
  assert.equal(resolveModelName("gpt-3.5-turbo"), "gpt-5.6-terra");
  assert.equal(resolveModelName("gpt-4"), "gpt-5.6-sol");
  assert.equal(resolveModelName("gpt-4-turbo"), "gpt-5.6-sol");
  assert.equal(getModel("gpt-3.5-turbo").name, "gpt-5.6-terra");
  assert.equal(getModel("gpt-4").name, "gpt-5.6-sol");
  assert.equal(getModel("gpt-4-turbo").name, "gpt-5.6-sol");
});

test("active models and custom model IDs keep their existing behavior", () => {
  assert.equal(getModel("gpt-4o").name, "gpt-4o");
  assert.equal(getModel("deepseek-chat").name, "deepseek-chat");
  assert.equal(getModel("MiniMax-M3").name, "MiniMax-M3");

  const custom = getModel("my-custom-model");
  assert.equal(custom.name, "my-custom-model");
  assert.equal(custom.max_token, getModel("").max_token);
  assert.equal(custom.cost_per_call, getModel("").cost_per_call);
});
