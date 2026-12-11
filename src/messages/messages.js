import { PermissionError, ValidationError } from "../core/errors.js";
import { Message } from "./message.js";
import { ConversationStore } from "./conversations.js";

class MessageService {
  constructor(options = {}) {
    const {
      transport = null,
      conversationStore = new ConversationStore(),
      onMessageReceived = null
    } = options;

    if (transport !== null && typeof transport !== "object") {
      throw new ValidationError("transport must be an object or null");
    }
    if (onMessageReceived !== null && typeof onMessageReceived !== "function") {
      throw new ValidationError("onMessageReceived must be a function or null");
    }

    this.transport = transport;
    this.conversationStore = conversationStore;
    this.onMessageReceived = onMessageReceived;
  }

  #normalizeContent(content) {
    if (typeof content === "string") {
      return { type: "text", text: content };
    }
    if (!content || typeof content !== "object") {
      throw new ValidationError("Message content must be a string or an object");
    }
    if (typeof content.text === "string" && content.text.trim().length > 0) {
      return {
        type: content.type ?? "text",
        text: content.text,
        replyToId: content.replyToId ?? null
      };
    }
    throw new ValidationError("Unsupported or empty message content");
  }

  async sendMessage(chatId, content) {
    if (!chatId || typeof chatId !== "string") {
      throw new ValidationError("chatId must be a non-empty string");
    }

    const normalized = this.#normalizeContent(content);

    if (!this.transport || typeof this.transport.sendMessage !== "function") {
      throw new PermissionError(
        "No active messaging transport configured for sending messages",
        "MESSAGING_TRANSPORT_UNAVAILABLE"
      );
    }

    const result = await this.transport.sendMessage({
      chatId,
      ...normalized
    });

    const sentMessage = new Message(
      {
        id: result?.id ?? `local_${Date.now()}`,
        sender: result?.sender ?? "self",
        chat: chatId,
        body: normalized.text,
        type: normalized.type,
        timestamp: typeof result?.timestamp === "number" ? result.timestamp : Date.now(),
        raw: result ?? null
      },
      (msg, replyContent) => this.replyToMessage(msg, replyContent)
    );

    this.conversationStore.appendMessage(chatId, sentMessage);
    return sentMessage;
  }

  async replyToMessage(targetMessage, content) {
    if (!(targetMessage instanceof Message) || !targetMessage.chat) {
      throw new ValidationError("targetMessage must be a valid Message instance with a chat id");
    }

    const payload = typeof content === "string"
      ? { text: content, replyToId: targetMessage.id }
      : { ...(content ?? {}), replyToId: targetMessage.id };

    return this.sendMessage(targetMessage.chat, payload);
  }

  handleIncomingMessage(rawData) {
    const msg = new Message(rawData, (m, replyContent) => this.replyToMessage(m, replyContent));
    if (msg.chat) {
      this.conversationStore.appendMessage(msg.chat, msg);
    }
    if (this.onMessageReceived) {
      this.onMessageReceived(msg);
    }
    return msg;
  }

  getConversations() {
    return this.conversationStore.listConversations();
  }

  getHistory(chatId, limit = null) {
    return this.conversationStore.getHistory(chatId, limit);
  }
}

export { MessageService };
