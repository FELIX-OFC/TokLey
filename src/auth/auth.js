import { AuthError, ValidationError } from "../core/errors.js";
import { SessionManager } from "./session.js";

class AuthManager {
  constructor(options = {}) {
    const {
      sessionManager = new SessionManager(),
      refreshHandler = null
    } = options;

    if (refreshHandler !== null && typeof refreshHandler !== "function") {
      throw new ValidationError("refreshHandler must be a function or null");
    }

    this.sessionManager = sessionManager;
    this.refreshHandler = refreshHandler;
    this.credentials = null;
  }

  async initialize() {
    const stored = await this.sessionManager.load();
    if (!stored) {
      this.credentials = null;
      return null;
    }

    this.credentials = stored;
    return this.credentials;
  }

  async setCredentials(credentials) {
    if (!credentials || typeof credentials !== "object") {
      throw new ValidationError("Credentials must be a non-null object");
    }

    const normalized = {
      accessToken: credentials.accessToken ?? null,
      refreshToken: credentials.refreshToken ?? null,
      tokenType: credentials.tokenType ?? null,
      expiresAt: typeof credentials.expiresAt === "number" ? credentials.expiresAt : null,
      metadata: credentials.metadata && typeof credentials.metadata === "object"
        ? credentials.metadata
        : {}
    };

    this.credentials = await this.sessionManager.save(normalized);
    return this.credentials;
  }

  getCredentials() {
    return this.credentials;
  }

  async getValidCredentials() {
    const current = this.credentials ?? (await this.initialize());
    if (!current) {
      throw new AuthError("No active authentication session found", "AUTH_MISSING_SESSION");
    }

    const expired = await this.sessionManager.isExpired(current);
    if (!expired) {
      return current;
    }

    if (!this.refreshHandler) {
      throw new AuthError(
        "Authentication session expired and no refreshHandler is configured",
        "AUTH_EXPIRED_NO_REFRESH"
      );
    }

    const refreshed = await this.refreshHandler(current);
    if (!refreshed || typeof refreshed !== "object") {
      throw new AuthError("refreshHandler returned invalid credentials", "AUTH_REFRESH_FAILED");
    }

    return this.setCredentials(refreshed);
  }

  async logout() {
    this.credentials = null;
    await this.sessionManager.clear();
  }
}

export { AuthManager };
