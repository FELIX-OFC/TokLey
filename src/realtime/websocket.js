import { ConnectionError, ValidationError } from "../core/errors.js";
import { EventBus } from "../core/events.js";

class RealtimeSocket {
  constructor(options = {}) {
    const {
      url = null,
      WebSocketImpl = globalThis.WebSocket ?? null,
      eventBus = new EventBus()
    } = options;

    this.url = url;
    this.WebSocketImpl = WebSocketImpl;
    this.eventBus = eventBus;
    this.socket = null;
    this.connected = false;
  }

  async connect(overrideUrl = null) {
    const targetUrl = overrideUrl ?? this.url;
    if (!targetUrl || typeof targetUrl !== "string") {
      throw new ValidationError("A valid WebSocket URL is required", "WS_INVALID_URL");
    }
    if (typeof this.WebSocketImpl !== "function") {
      throw new ConnectionError(
        "No WebSocket implementation available in this Node.js runtime",
        "WS_UNAVAILABLE"
      );
    }

    if (this.socket && this.connected) {
      return true;
    }

    return new Promise((resolve, reject) => {
      let settled = false;
      const ws = new this.WebSocketImpl(targetUrl);
      this.socket = ws;

      ws.addEventListener("open", () => {
        this.connected = true;
        this.eventBus.emit("ws:open", { url: targetUrl });
        if (!settled) {
          settled = true;
          resolve(true);
        }
      });

      ws.addEventListener("message", (event) => {
        this.eventBus.emit("ws:message", event.data);
      });

      ws.addEventListener("close", (event) => {
        this.connected = false;
        this.socket = null;
        this.eventBus.emit("ws:close", {
          code: event.code ?? null,
          reason: event.reason ?? ""
        });
        if (!settled) {
          settled = true;
          reject(new ConnectionError("WebSocket closed before opening", "WS_CLOSED_EARLY"));
        }
      });

      ws.addEventListener("error", (event) => {
        this.eventBus.emit("ws:error", event);
        if (!settled) {
          settled = true;
          reject(new ConnectionError("WebSocket connection error", "WS_ERROR"));
        }
      });
    });
  }

  send(data) {
    if (!this.socket || !this.connected) {
      throw new ConnectionError("WebSocket is not connected", "WS_NOT_CONNECTED");
    }
    const payload = typeof data === "string" ? data : JSON.stringify(data);
    this.socket.send(payload);
  }

  close(code = 1000, reason = "client_disconnect") {
    if (this.socket) {
      this.socket.close(code, reason);
      this.socket = null;
    }
    this.connected = false;
  }

  on(eventName, handler) {
    return this.eventBus.on(eventName, handler);
  }

  off(eventName, handler) {
    return this.eventBus.off(eventName, handler);
  }
}

export { RealtimeSocket };
