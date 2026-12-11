import { EventEmitter } from "node:events";
import { ValidationError } from "./errors.js";

class EventBus {
  constructor(options = {}) {
    const { dedupeWindowMs = 1000, maxSeenIds = 5000 } = options;
    this.emitter = new EventEmitter();
    this.dedupeWindowMs = Math.max(0, dedupeWindowMs);
    this.maxSeenIds = Math.max(100, maxSeenIds);
    this.seenEvents = new Map();
  }

  #assertHandler(handler) {
    if (typeof handler !== "function") {
      throw new ValidationError("Event handler must be a function");
    }
  }

  #isDuplicate(eventKey) {
    if (!eventKey || this.dedupeWindowMs === 0) {
      return false;
    }

    const now = Date.now();
    const previousTimestamp = this.seenEvents.get(eventKey);

    if (typeof previousTimestamp === "number" && now - previousTimestamp <= this.dedupeWindowMs) {
      return true;
    }

    this.seenEvents.set(eventKey, now);

    if (this.seenEvents.size > this.maxSeenIds) {
      const oldestKey = this.seenEvents.keys().next().value;
      if (oldestKey !== undefined) {
        this.seenEvents.delete(oldestKey);
      }
    }

    return false;
  }

  on(eventName, handler) {
    this.#assertHandler(handler);
    this.emitter.on(eventName, handler);
    return this;
  }

  once(eventName, handler) {
    this.#assertHandler(handler);
    this.emitter.once(eventName, handler);
    return this;
  }

  off(eventName, handler) {
    this.#assertHandler(handler);
    this.emitter.off(eventName, handler);
    return this;
  }

  removeAllListeners(eventName) {
    if (eventName) {
      this.emitter.removeAllListeners(eventName);
    } else {
      this.emitter.removeAllListeners();
    }
    return this;
  }

  emit(eventName, payload, dedupeId = null) {
    const dedupeKey = dedupeId ? `${eventName}:${dedupeId}` : null;
    if (dedupeKey && this.#isDuplicate(dedupeKey)) {
      return false;
    }
    return this.emitter.emit(eventName, payload);
  }
}

export { EventBus };
