import type { Message } from "@/types";

export const getConversationHistoryForPrompt = (messageList: Message[], conversationId: string, currentMessageId: string): Message[] => {
  return messageList.filter((message) => message.conversationId === conversationId && message.id !== currentMessageId);
};
