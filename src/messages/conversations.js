import { ValidationError } from "../core/errors.js";

class ConversationStore {
  constructor(options = {}) {
    const { maxHistoryPerChat = 200 } = options;
    this.maxHistoryPerChat = Math.max(10, maxHistoryPerChat);
    this.conversations = new Map();
    this.histories = new Map();
  }

  upsertConversation(conversation) {
    if (!conversation || typeof conversation !== "object" || !conversation.id) {
      throw new ValidationError("Conversation must be an object with a valid id");
    }

    const existing = this.conversations.get(conversation.id) ?? {
      id: conversation.id,
      title: null,
      participants: [],
      status: null,
      updatedAt: Date.now()
    };

    const merged = {
      ...existing,
      ...conversation,
      updatedAt: conversation.updatedAt ?? Date.now()
    };

    this.conversations.set(conversation.id, merged);
    return merged;
  }

  getConversation(chatId) {
    if (!chatId || typeof chatId !== "string") {
      throw new ValidationError("chatId must be a non-empty string");
    }
    return this.conversations.get(chatId) ?? null;
  }

  listConversations() {
    return Array.from(this.conversations.values());
  }

  appendMessage(chatId, message) {
    if (!chatId || typeof chatId !== "string") {
      throw new ValidationError("chatId must be a non-empty string");
    }
    if (!message) {
      throw new ValidationError("Message is required");
    }

    const currentHistory = this.histories.get(chatId) ?? [];
    currentHistory.push(message);

    if (currentHistory.length > this.maxHistoryPerChat) {
      currentHistory.splice(0, currentHistory.length - this.maxHistoryPerChat);
    }

    this.histories.set(chatId, currentHistory);
    this.upsertConversation({
      id: chatId,
      lastMessage: message,
      updatedAt: typeof message.timestamp === "number" ? message.timestamp : Date.now()
    });

    return currentHistory;
  }

  getHistory(chatId, limit = null) {
    if (!chatId || typeof chatId !== "string") {
      throw new ValidationError("chatId must be a non-empty string");
    }
    const history = this.histories.get(chatId) ?? [];
    if (typeof limit === "number" && limit > 0) {
      return history.slice(-limit);
    }
    return [...history];
  }
}

export { ConversationStore };
