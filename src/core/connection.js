import { EventBus } from "./events.js";
import { ConnectionError } from "./errors.js";

const CONNECTION_STATES = Object.freeze({
  DISCONNECTED: "disconnected",
  CONNECTING: "connecting",
  CONNECTED: "connected",
  RECONNECTING: "reconnecting"
});

class ConnectionManager {
  constructor(options = {}) {
    const {
      events = new EventBus(),
      maxReconnectAttempts = 5,
      baseReconnectDelayMs = 1000,
      maxReconnectDelayMs = 30000
    } = options;

    this.events = events;
    this.maxReconnectAttempts = maxReconnectAttempts;
    this.baseReconnectDelayMs = baseReconnectDelayMs;
    this.maxReconnectDelayMs = maxReconnectDelayMs;
    this.state = CONNECTION_STATES.DISCONNECTED;
    this.reconnectAttempts = 0;
    this._reconnectTimer = null;
    this._connectFn = null;
  }

  getState() {
    return this.state;
  }

  isConnected() {
    return this.state === CONNECTION_STATES.CONNECTED;
  }

  #setState(nextState, meta = null) {
    this.state = nextState;
    this.events.emit("connection_state", { state: nextState, meta });
    if (nextState === CONNECTION_STATES.CONNECTED) {
      this.events.emit("ready", { state: nextState, meta });
    } else if (nextState === CONNECTION_STATES.DISCONNECTED) {
      this.events.emit("disconnected", { state: nextState, meta });
    }
  }

  async connect(connectFn, meta = null) {
    if (typeof connectFn === "function") {
      this._connectFn = connectFn;
    }
    this.#clearTimer();
    this.#setState(CONNECTION_STATES.CONNECTING, meta);

    try {
      if (typeof this._connectFn === "function") {
        await this._connectFn();
      }
      this.reconnectAttempts = 0;
      this.#setState(CONNECTION_STATES.CONNECTED, meta);
      return true;
    } catch (error) {
      this.#setState(CONNECTION_STATES.DISCONNECTED, { error });
      throw error instanceof ConnectionError
        ? error
        : new ConnectionError(error?.message || "Connection failed", "CONNECTION_FAILED", {
            cause: error?.message
          });
    }
  }

  async disconnect(reason = "manual") {
    this.#clearTimer();
    this.reconnectAttempts = 0;
    this.#setState(CONNECTION_STATES.DISCONNECTED, { reason });
    return true;
  }

  scheduleReconnect(meta = null) {
    if (this.#reconnectTimer || typeof this._connectFn !== "function") {
      return false;
    }
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      this.#setState(CONNECTION_STATES.DISCONNECTED, { reason: "max_reconnect_attempts", meta });
      return false;
    }

    this.reconnectAttempts += 1;
    const delay = Math.min(
      this.baseReconnectDelayMs * 2 ** (this.reconnectAttempts - 1),
      this.maxReconnectDelayMs
    );

    this.#setState(CONNECTION_STATES.RECONNECTING, {
      attempt: this.reconnectAttempts,
      delayMs: delay,
      meta
    });

    this._reconnectTimer = setTimeout(async () => {
      this._reconnectTimer = null;
      try {
        await this.connect(this._connectFn, meta);
      } catch (error) {
        this.events.emit("error", error);
        this.scheduleReconnect(meta);
      }
    }, delay);

    if (typeof this._reconnectTimer.unref === "function") {
      this._reconnectTimer.unref();
    }

    return true;
  }

  #clearTimer() {
    if (this._reconnectTimer) {
      clearTimeout(this._reconnectTimer);
      this._reconnectTimer = null;
    }
  }
}

export { CONNECTION_STATES, ConnectionManager };
