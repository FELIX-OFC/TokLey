import { SessionError, ValidationError } from "../core/errors.js";
import { MemoryStorage } from "./storage.js";

class SessionManager {
  constructor(options = {}) {
    const {
      storage = new MemoryStorage(),
      sessionId = "default",
      keyPrefix = "tokleys:session"
    } = options;

    if (!sessionId || typeof sessionId !== "string") {
      throw new ValidationError("A valid sessionId is required");
    }

    this.storage = storage;
    this.sessionId = sessionId;
    this.keyPrefix = keyPrefix;
  }

  #getKey() {
    return `${this.keyPrefix}:${this.sessionId}`;
  }

  async load() {
    const raw = await this.storage.get(this.#getKey());
    if (!raw) {
      return null;
    }

    if (typeof raw === "string") {
      try {
        return JSON.parse(raw);
      } catch {
        throw new SessionError("Invalid session data format", "SESSION_INVALID_DATA");
      }
    }

    if (typeof raw === "object") {
      return raw;
    }

    throw new SessionError("Unsupported session payload", "SESSION_UNSUPPORTED_PAYLOAD");
  }

  async save(sessionData) {
    if (!sessionData || typeof sessionData !== "object") {
      throw new ValidationError("Session data must be a non-null object");
    }

    const payload = {
      sessionId: this.sessionId,
      updatedAt: Date.now(),
      ...sessionData
    };

    await this.storage.set(this.#getKey(), JSON.stringify(payload));
    return payload;
  }

  async clear() {
    await this.storage.delete(this.#getKey());
  }

  async isExpired(sessionData = null) {
    const current = sessionData ?? (await this.load());
    if (!current || typeof current !== "object") {
      return true;
    }

    if (typeof current.expiresAt === "number") {
      return Date.now() >= current.expiresAt;
    }

    return false;
  }
}

export { SessionManager };
