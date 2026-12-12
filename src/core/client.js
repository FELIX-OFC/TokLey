import { EventBus } from "./events.js";
import { ConnectionManager } from "./connection.js";
import { AuthManager } from "../auth/auth.js";
import { MessageService } from "../messages/messages.js";
import { ConversationStore } from "../messages/conversations.js";
import { ImageHandler } from "../media/images.js";
import { VideoHandler } from "../media/videos.js";
import { UserService } from "../users/users.js";
import { SyncQueue } from "../realtime/synchronization.js";
import { ValidationError } from "./errors.js";

class TokLeys {
  constructor(options = {}) {
    const {
      transport = null,
      storage = undefined,
      sessionId = "default",
      refreshHandler = null,
      maxReconnectAttempts = 5,
      baseReconnectDelayMs = 1000,
      maxReconnectDelayMs = 30000,
      queueConcurrency = 1,
      queueMinIntervalMs = 250
    } = options;

    this.transport = transport;
    this.events = new EventBus();
    this.conversations = new ConversationStore();
    this.queue = new SyncQueue({
      concurrency: queueConcurrency,
      minIntervalMs: queueMinIntervalMs
    });

    this.auth = new AuthManager({
      sessionId,
      storage,
      refreshHandler
    });

    this.messages = new MessageService({
      transport,
      conversationStore: this.conversations,
      onMessageReceived: (message) => {
        this.events.emit("message", message, message.id ?? null);
        this.events.emit("message_received", message, message.id ?? null);
      }
    });

    this.images = new ImageHandler({ transport });
    this.videos = new VideoHandler({ transport });
    this.users = new UserService({ transport });

    this.connection = new ConnectionManager({
      maxReconnectAttempts,
      baseReconnectDelayMs,
      maxReconnectDelayMs,
      connectHandler: async () => {
        await this.auth.initialize();
        if (this.transport && typeof this.transport.connect === "function") {
          await this.transport.connect(this);
        }
      },
      disconnectHandler: async (reason) => {
        if (this.transport && typeof this.transport.disconnect === "function") {
          await this.transport.disconnect(reason);
        }
      },
      onStateChange: ({ currentState, meta }) => {
        this.events.emit("connection_state", { state: currentState, meta });
        if (currentState === "connected") {
          this.events.emit("ready", { state: currentState });
        } else if (currentState === "disconnected") {
          this.events.emit("disconnected", { state: currentState, meta });
        }
      }
    });
  }

  on(eventName, handler) {
    this.events.on(eventName, handler);
    return this;
  }

  once(eventName, handler) {
    this.events.once(eventName, handler);
    return this;
  }

  off(eventName, handler) {
    this.events.off(eventName, handler);
    return this;
  }

  async connect() {
    try {
      return await this.queue.enqueue(() => this.connection.connect());
    } catch (error) {
      this.events.emit("error", error);
      throw error;
    }
  }

  async disconnect(reason = "manual") {
    try {
      return await this.queue.enqueue(() => this.connection.disconnect(reason));
    } catch (error) {
      this.events.emit("error", error);
      throw error;
    }
  }

  async sendMessage(chatId, content) {
    if (!chatId || typeof chatId !== "string") {
      throw new ValidationError("chatId must be a non-empty string");
    }
    try {
      return await this.queue.enqueue(() => this.messages.sendMessage(chatId, content));
    } catch (error) {
      this.events.emit("error", error);
      throw error;
    }
  }

  async getUser(userId, options = {}) {
    try {
      return await this.users.getUser(userId, options);
    } catch (error) {
      this.events.emit("error", error);
      throw error;
    }
  }

  getConversations() {
    return this.conversations.listConversations();
  }

  getHistory(chatId, limit = null) {
    return this.conversations.getHistory(chatId, limit);
  }
}

export { TokLeys };
