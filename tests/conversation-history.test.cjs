const assert = require("node:assert/strict");
const { test } = require("node:test");
require("ts-node").register({ transpileOnly: true, compilerOptions: { module: "CommonJS" } });
const { getConversationHistoryForPrompt } = require("../src/utils/message");

const message = (id, conversationId, content) => ({
  id,
  conversationId,
  creatorId: "user-1",
  creatorRole: content.startsWith("question") ? "user" : "assistant",
  createdAt: 0,
  content,
  status: "DONE",
});

test("conversation history excludes the current question and other conversations", () => {
  const previousQuestion = message("m1", "conversation-1", "question 1");
  const previousAnswer = message("m2", "conversation-1", "answer 1");
  const currentQuestion = message("m3", "conversation-1", "question 2");
  const otherConversation = message("m4", "conversation-2", "question 3");

  const history = getConversationHistoryForPrompt(
    [previousQuestion, previousAnswer, currentQuestion, otherConversation],
    "conversation-1",
    currentQuestion.id
  );

  assert.deepEqual(
    history.map((item) => item.id),
    ["m1", "m2"]
  );
});

test("conversation history is empty when the current question is the first message", () => {
  const currentQuestion = message("m1", "conversation-1", "question 1");

  assert.deepEqual(getConversationHistoryForPrompt([currentQuestion], "conversation-1", currentQuestion.id), []);
});
