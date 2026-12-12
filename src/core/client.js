import { EventBus } from "./events.js";
import { ConnectionManager } from "./connection.js";
import { AuthManager } from "../auth/auth.js";
import { MemoryStorage } from "../auth/storage.js";
import { ConversationStore } from "../messages/conversations.js";
import { MessageService } from "../messages/messages.js";
import { ImageHandler } from "../media/images.js";
import { VideoHandler } from "../media/videos.js";
import { UserService } from "../users/users.js";
import { SyncQueue } from "../realtime/synchronization.js";
import { PermissionError } from "./errors.js";

class TokLeys {
  constructor(options = {}) {
    const {
      transport = null,
      storage = new MemoryStorage(),
      sessionId = "default",
      refreshHandler = null,
      maxReconnectAttempts = 5,
      baseReconnectDelayMs = 1000,
      maxReconnectDelayMs = 30000,
      queueConcurrency = 1,
      queueMinIntervalMs = 250
    } = options;

    this.transport = transport;
    this.storage = storage;
    this.sessionId = sessionId;
    this.events = new EventBus();
    this.queue = new SyncQueue({
      concurrency: queueConcurrency,
      minIntervalMs: queueMinIntervalMs
    });

    this.auth = new AuthManager({
      storage,
      sessionId,
      refreshHandler
    });

    this.connection = new ConnectionManager({
      events: this.events,
      maxReconnectAttempts,
      baseReconnectDelayMs,
      maxReconnectDelayMs
    });

    this.conversations = new ConversationStore();
    this.messages = new MessageService({
      transport: this.transport,
      events: this.events,
      conversations: this.conversations,
      queue: this.queue
    });

    this.images = new ImageHandler({
      transport: this.transport,
      queue: this.queue
    });

    this.videos = new VideoHandler({
      transport: this.transport,
      queue: this.queue
    });

    this.users = new UserService({
      transport: this.transport,
      queue: this.queue
    });
  }

  getConnectionMode() {
    if (!this.transport) {
      return "simulated";
    }
    if (this.transport.isReal === true || this.transport.mode === "real") {
      return "real";
    }
    if (this.transport.mode === "webhook") {
      return "webhook";
    }
    return "simulated";
  }

  on(event, handler) {
    this.events.on(event, handler);
    return this;
  }

  once(event, handler) {
    this.events.once(event, handler);
    return this;
  }

  off(event, handler) {
    this.events.off(event, handler);
    return this;
  }

  async connect() {
    const mode = this.getConnectionMode();
    return this.queue.enqueue(async () => {
      await this.auth.initialize(this.sessionId);
      return this.connection.connect(async () => {
        if (this.transport && typeof this.transport.connect === "function") {
          await this.transport.connect(this);
        }
      }, { mode, sessionId: this.sessionId });
    });
  }

  async disconnect(reason = "manual") {
    return this.queue.enqueue(async () => {
      if (this.transport && typeof this.transport.disconnect === "function") {
        await this.transport.disconnect(reason);
      }
      return this.connection.disconnect(reason);
    });
  }

  async sendMessage(chatId, content) {
    if (!this.transport || typeof this.transport.sendMessage !== "function") {
      const err = new PermissionError("No messaging transport configured", "MESSAGING_TRANSPORT_UNAVAILABLE");
      this.events.emit("error", err);
      throw err;
    }
    try {
      return await this.messages.sendMessage(chatId, content);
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
    return this.conversations.list();
  }

  getHistory(chatId, limit = null) {
    return this.conversations.getHistory(chatId, limit);
  }
}

export { TokLeys };
