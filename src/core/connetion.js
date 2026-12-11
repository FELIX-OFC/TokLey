import { ConnectionError, ValidationError } from "../core/errors.js";

const CONNECTION_STATES = Object.freeze({
  DISCONNECTED: "disconnected",
  CONNECTING: "connecting",
  CONNECTED: "connected",
  RECONNECTING: "reconnecting"
});

class ConnectionManager {
  constructor(options = {}) {
    const {
      connectHandler,
      disconnectHandler = null,
      maxReconnectAttempts = 5,
      baseReconnectDelayMs = 1000,
      maxReconnectDelayMs = 30000,
      onStateChange = null
    } = options;

    if (typeof connectHandler !== "function") {
      throw new ValidationError("connectHandler must be a function");
    }
    if (disconnectHandler !== null && typeof disconnectHandler !== "function") {
      throw new ValidationError("disconnectHandler must be a function or null");
    }
    if (onStateChange !== null && typeof onStateChange !== "function") {
      throw new ValidationError("onStateChange must be a function or null");
    }

    this.connectHandler = connectHandler;
    this.disconnectHandler = disconnectHandler;
    this.maxReconnectAttempts = Math.max(0, maxReconnectAttempts);
    this.baseReconnectDelayMs = Math.max(100, baseReconnectDelayMs);
    this.maxReconnectDelayMs = Math.max(this.baseReconnectDelayMs, maxReconnectDelayMs);
    this.onStateChange = onStateChange;

    this.state = CONNECTION_STATES.DISCONNECTED;
    this.reconnectAttempts = 0;
    this.manualDisconnect = false;
    this.activeConnectPromise = null;
    this.reconnectTimer = null;
  }

  getState() {
    return this.state;
  }

  isConnected() {
    return this.state === CONNECTION_STATES.CONNECTED;
  }

  #setState(nextState, meta = null) {
    if (this.state === nextState) {
      return;
    }
    const previousState = this.state;
    this.state = nextState;
    if (this.onStateChange) {
      this.onStateChange({
        previousState,
        currentState: nextState,
        meta
      });
    }
  }

  #clearReconnectTimer() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  async connect() {
    this.#clearReconnectTimer();

    if (this.state === CONNECTION_STATES.CONNECTED) {
      return true;
    }

    if (this.activeConnectPromise) {
      return this.activeConnectPromise;
    }

    this.manualDisconnect = false;
    this.#setState(CONNECTION_STATES.CONNECTING);

    this.activeConnectPromise = (async () => {
      try {
        await this.connectHandler();
        this.reconnectAttempts = 0;
        this.#setState(CONNECTION_STATES.CONNECTED);
        return true;
      } catch (error) {
        this.#setState(CONNECTION_STATES.DISCONNECTED, { error });
        throw new ConnectionError("Failed to establish connection", "CONNECTION_FAILED", {
          cause: error?.message ?? String(error)
        });
      } finally {
        this.activeConnectPromise = null;
      }
    })();

    return this.activeConnectPromise;
  }

  async disconnect(reason = "manual") {
    this.manualDisconnect = true;
    this.#clearReconnectTimer();

    if (this.disconnectHandler) {
      try {
        await this.disconnectHandler(reason);
      } catch (error) {
        throw new ConnectionError("Failed during disconnect", "DISCONNECT_FAILED", {
          cause: error?.message ?? String(error)
        });
      }
    }

    this.#setState(CONNECTION_STATES.DISCONNECTED, { reason });
  }

  scheduleReconnect(reason = "interrupted") {
    if (this.manualDisconnect || this.reconnectTimer) {
      return false;
    }

    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      this.#setState(CONNECTION_STATES.DISCONNECTED, {
        reason,
        exhausted: true
      });
      return false;
    }

    this.reconnectAttempts += 1;
    const delay = Math.min(
      this.baseReconnectDelayMs * 2 ** (this.reconnectAttempts - 1),
      this.maxReconnectDelayMs
    );

    this.#setState(CONNECTION_STATES.RECONNECTING, {
      reason,
      attempt: this.reconnectAttempts,
      maxAttempts: this.maxReconnectAttempts,
      delayMs: delay
    });

    this.reconnectTimer = setTimeout(async () => {
      this.reconnectTimer = null;
      if (this.manualDisconnect) {
        return;
      }
      try {
        await this.connect();
      } catch {
        this.scheduleReconnect("reconnect_attempt_failed");
      }
    }, delay);

    return true;
  }
}

export { CONNECTION_STATES, ConnectionManager };
