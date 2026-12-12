import { AuthError } from "../core/errors.js";
import { SessionManager } from "./session.js";
import { MemoryStorage } from "./storage.js";

class AuthManager {
  constructor(options = {}) {
    const {
      storage = new MemoryStorage(),
      sessionId = "default",
      refreshHandler = null,
      refreshSkewMs = 30000
    } = options;

    this.sessionId = sessionId;
    this.sessions = new SessionManager({ storage, sessionId });
    this.refreshHandler = typeof refreshHandler === "function" ? refreshHandler : null;
    this.refreshSkewMs = refreshSkewMs;
    this.credentials = null;
    this._refreshPromise = null;
  }

  async initialize(sessionId = this.sessionId) {
    this.sessionId = sessionId;
    this.sessions.sessionId = sessionId;
    const loaded = await this.sessions.load();
    this.credentials = loaded ? { ...loaded } : null;
    return this.credentials;
  }

  async setCredentials(credentials, sessionId = this.sessionId) {
    this.sessionId = sessionId;
    this.sessions.sessionId = sessionId;
    this.credentials = credentials ? { ...credentials } : null;
    await this.sessions.save(this.credentials);
    return this.credentials;
  }

  getCredentials() {
    return this.credentials ? { ...this.credentials } : null;
  }

  isExpired(creds = this.credentials) {
    if (!creds || typeof creds.expiresAt !== "number") {
      return false;
    }
    return Date.now() + this.refreshSkewMs >= creds.expiresAt;
  }

  async refresh() {
    if (this._refreshPromise) {
      return this._refreshPromise;
    }

    this._refreshPromise = (async () => {
      if (!this.refreshHandler) {
        throw new AuthError(
          "Session credentials expired and no refreshHandler was configured",
          "AUTH_EXPIRED_NO_REFRESH"
        );
      }

      try {
        const refreshed = await this.refreshHandler(this.getCredentials());
        if (!refreshed || typeof refreshed !== "object") {
          throw new AuthError("refreshHandler returned invalid credentials", "AUTH_REFRESH_FAILED");
        }
        await this.setCredentials(refreshed, this.sessionId);
        return this.getCredentials();
      } catch (error) {
        if (error instanceof AuthError) {
          throw error;
        }
        throw new AuthError(
          error?.message || "Failed to refresh authentication credentials",
          "AUTH_REFRESH_FAILED",
          { cause: error?.message }
        );
      } finally {
        this._refreshPromise = null;
      }
    })();

    return this._refreshPromise;
  }

  async getValidCredentials(options = {}) {
    const { requireSession = false } = options;

    if (!this.credentials) {
      await this.initialize(this.sessionId);
    }

    if (!this.credentials) {
      if (requireSession) {
        throw new AuthError(
          `No active session found for "${this.sessionId}". Authenticate before connecting.`,
          "AUTH_MISSING_SESSION",
          { sessionId: this.sessionId }
        );
      }
      return null;
    }

    if (this.isExpired(this.credentials)) {
      return this.refresh();
    }

    return this.getCredentials();
  }

  async logout() {
    this.credentials = null;
    await this.sessions.clear();
    return true;
  }
}

export { AuthManager };
