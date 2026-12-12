import { SessionError, ValidationError } from "../core/errors.js";

class SqliteStorage {
  constructor(options = {}) {
    const {
      db = null,
      tableName = "tokleys_sessions"
    } = options;

    if (!db || typeof db.exec !== "function" || typeof db.prepare !== "function") {
      throw new ValidationError(
        "SqliteStorage requires a database instance with exec() and prepare()",
        "STORAGE_INVALID_SQLITE_DB"
      );
    }

    if (!/^[a-zA-Z0-9_]+$/.test(tableName)) {
      throw new ValidationError("Invalid SQLite table name", "STORAGE_INVALID_TABLE");
    }

    this.db = db;
    this.tableName = tableName;
    this.#initTable();
  }

  #initTable() {
    try {
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS ${this.tableName} (
          session_key TEXT PRIMARY KEY,
          payload TEXT NOT NULL,
          updated_at INTEGER NOT NULL
        )
      `);
    } catch (error) {
      throw new SessionError("Failed to initialize SQLite session table", "STORAGE_SQLITE_INIT_FAILED", {
        cause: error.message
      });
    }
  }

  async get(key) {
    if (!key || typeof key !== "string") {
      throw new ValidationError("Storage key must be a non-empty string");
    }

    try {
      const stmt = this.db.prepare(
        `SELECT payload FROM ${this.tableName} WHERE session_key = ?`
      );
      const row = typeof stmt.get === "function" ? stmt.get(key) : null;
      if (!row || typeof row.payload !== "string") {
        return null;
      }
      return JSON.parse(row.payload);
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      throw new SessionError("Failed to read session from SQLite", "STORAGE_SQLITE_READ_FAILED", {
        cause: error.message
      });
    }
  }

  async set(key, value) {
    if (!key || typeof key !== "string") {
      throw new ValidationError("Storage key must be a non-empty string");
    }

    try {
      const serialized = JSON.stringify(value);
      const now = Date.now();
      const stmt = this.db.prepare(`
        INSERT INTO ${this.tableName} (session_key, payload, updated_at)
        VALUES (?, ?, ?)
        ON CONFLICT(session_key) DO UPDATE SET
          payload = excluded.payload,
          updated_at = excluded.updated_at
      `);

      if (typeof stmt.run === "function") {
        stmt.run(key, serialized, now);
      }
      return true;
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      throw new SessionError("Failed to write session to SQLite", "STORAGE_SQLITE_WRITE_FAILED", {
        cause: error.message
      });
    }
  }

  async delete(key) {
    if (!key || typeof key !== "string") {
      throw new ValidationError("Storage key must be a non-empty string");
    }

    try {
      const stmt = this.db.prepare(
        `DELETE FROM ${this.tableName} WHERE session_key = ?`
      );
      if (typeof stmt.run === "function") {
        stmt.run(key);
      }
      return true;
    } catch (error) {
      throw new SessionError("Failed to delete session from SQLite", "STORAGE_SQLITE_DELETE_FAILED", {
        cause: error.message
      });
    }
  }

  async has(key) {
    const value = await this.get(key);
    return value !== null;
  }
}

export { SqliteStorage };
