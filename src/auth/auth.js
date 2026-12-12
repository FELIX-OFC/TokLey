import { AuthError } from "../core/errors.js";
import { MemoryStorage } from "./storage.js";
import { SessionManager } from "./session.js";

class AuthManager {
  constructor(options = {}) {
    const {
      storage = new MemoryStorage(),
      sessionId = "default",
      sessionManager = null,
      refreshHandler = null,
      skewMs = 5000
    } = options;

    this.storage = storage;
    this.sessionId = sessionId;
    this.sessions = sessionManager || new SessionManager({ storage });
    this.refreshHandler = refreshHandler;
    this.skewMs = skewMs;
    this.credentials = null;
  }

  async initialize(sessionId = this.sessionId) {
    this.sessionId = sessionId;
    const loaded = await this.sessions.load(sessionId);
    this.credentials = loaded?.credentials ?? null;
    return this.credentials;
  }

  async setCredentials(credentials, sessionId = this.sessionId) {
    this.sessionId = sessionId;
    this.credentials = credentials ? { ...credentials } : null;
    await this.sessions.save(sessionId, this.credentials);
    return this.credentials;
  }

  isExpired(credentials = this.credentials) {
    if (!credentials || !credentials.expiresAt) {
      return false;
    }
    return Date.now() + this.skewMs >= Number(credentials.expiresAt);
  }

  async getValidCredentials() {
    if (!this.credentials) {
      await this.initialize(this.sessionId);
    }
    if (!this.credentials) {
      throw new AuthError("No active session credentials found", "AUTH_MISSING_SESSION");
    }
    if (!this.isExpired(this.credentials)) {
      return this.credentials;
    }
    if (typeof this.refreshHandler !== "function") {
      throw new AuthError("Session credentials expired and no refreshHandler provided", "AUTH_EXPIRED_NO_REFRESH");
    }

    try {
      const refreshed = await this.refreshHandler(this.credentials);
      await this.setCredentials(refreshed, this.sessionId);
      return this.credentials;
    } catch (error) {
      throw new AuthError("Failed to refresh session credentials", "AUTH_REFRESH_FAILED", {
        cause: error?.message
      });
    }
  }

  async logout(sessionId = this.sessionId) {
    this.credentials = null;
    await this.sessions.clear(sessionId);
    return true;
  }
}

export { AuthManager };
