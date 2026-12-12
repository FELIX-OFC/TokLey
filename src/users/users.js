import { PermissionError, ValidationError } from "../core/errors.js";

class UserService {
  constructor(options = {}) {
    const {
      transport = null,
      cacheTtlMs = 60000
    } = options;

    this.transport = transport;
    this.cacheTtlMs = Math.max(0, cacheTtlMs);
    this.cache = new Map();
  }

  #getCached(key) {
    if (this.cacheTtlMs === 0) {
      return null;
    }
    const entry = this.cache.get(key);
    if (!entry) {
      return null;
    }
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return null;
    }
    return entry.value;
  }

  #setCached(key, value) {
    if (this.cacheTtlMs === 0) {
      return;
    }
    this.cache.set(key, {
      value,
      expiresAt: Date.now() + this.cacheTtlMs
    });
  }

  normalizeUser(rawUser = {}) {
    if (!rawUser || typeof rawUser !== "object") {
      throw new ValidationError("User data must be a non-null object");
    }

    return {
      id: rawUser.id ?? rawUser.open_id ?? rawUser.userId ?? null,
      username: rawUser.username ?? rawUser.uniqueId ?? null,
      displayName: rawUser.displayName ?? rawUser.nickname ?? rawUser.display_name ?? null,
      avatarUrl: rawUser.avatarUrl ?? rawUser.avatar_url ?? null,
      raw: rawUser
    };
  }

  async getUser(userId, options = {}) {
    if (!userId || typeof userId !== "string") {
      throw new ValidationError("userId must be a non-empty string");
    }

    const cacheKey = `user:${userId}`;
    if (!options.bypassCache) {
      const cached = this.#getCached(cacheKey);
      if (cached) {
        return cached;
      }
    }

    if (!this.transport || typeof this.transport.getUser !== "function") {
      throw new PermissionError(
        "No active transport configured for fetching user info",
        "USER_TRANSPORT_UNAVAILABLE"
      );
    }

    const raw = await this.transport.getUser(userId);
    const normalized = this.normalizeUser(raw);
    this.#setCached(cacheKey, normalized);
    return normalized;
  }
}

export { UserService };
