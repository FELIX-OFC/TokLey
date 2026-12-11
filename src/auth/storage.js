import { mkdir, readFile, writeFile, rm } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { SessionError, ValidationError } from "../core/errors.js";

class MemoryStorage {
  constructor() {
    this.data = new Map();
  }

  async get(key) {
    return this.data.has(key) ? this.data.get(key) : null;
  }

  async set(key, value) {
    this.data.set(key, value);
  }

  async delete(key) {
    this.data.delete(key);
  }

  async clear() {
    this.data.clear();
  }
}

class FileStorage {
  constructor(filePath) {
    if (!filePath || typeof filePath !== "string") {
      throw new ValidationError("A valid file path is required for FileStorage");
    }
    this.filePath = resolve(filePath);
  }

  async #readStore() {
    try {
      const content = await readFile(this.filePath, "utf8");
      const parsed = JSON.parse(content);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (error) {
      if (error.code === "ENOENT") {
        return {};
      }
      if (error instanceof SyntaxError) {
        throw new SessionError("Corrupted session storage file", "SESSION_CORRUPTED", {
          filePath: this.filePath
        });
      }
      throw new SessionError("Failed to read session storage", "SESSION_READ_FAILED", {
        cause: error.message
      });
    }
  }

  async #writeStore(store) {
    try {
      await mkdir(dirname(this.filePath), { recursive: true });
      await writeFile(this.filePath, JSON.stringify(store, null, 2), "utf8");
    } catch (error) {
      throw new SessionError("Failed to write session storage", "SESSION_WRITE_FAILED", {
        cause: error.message
      });
    }
  }

  async get(key) {
    const store = await this.#readStore();
    return Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null;
  }

  async set(key, value) {
    const store = await this.#readStore();
    store[key] = value;
    await this.#writeStore(store);
  }

  async delete(key) {
    const store = await this.#readStore();
    if (Object.prototype.hasOwnProperty.call(store, key)) {
      delete store[key];
      await this.#writeStore(store);
    }
  }

  async clear() {
    try {
      await rm(this.filePath, { force: true });
    } catch (error) {
      throw new SessionError("Failed to clear session storage", "SESSION_CLEAR_FAILED", {
        cause: error.message
      });
    }
  }
}

export { MemoryStorage, FileStorage };
