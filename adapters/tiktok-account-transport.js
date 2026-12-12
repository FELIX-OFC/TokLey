import WebSocket from "ws";
import { ConnectionError, AuthError } from "../src/core/errors.js";

class TikTokAccountTransport {
  constructor(options = {}) {
    const {
      baseUrl = "https://www.tiktok.com",
      wsUrl = null,
      fetchImpl = globalThis.fetch ?? null,
      WebSocketImpl = globalThis.WebSocket ?? WebSocket,
      heartbeatMs = 25000,
      endpoints = {
        sendMessage: "/api/im/send/",
        getUser: "/api/user/detail/",
        pollMessages: "/api/im/inbox/"
      }
    } = options;

    this.baseUrl = baseUrl;
    this.wsUrl = wsUrl;
    this.fetchImpl = fetchImpl;
    this.WebSocketImpl = WebSocketImpl;
    this.heartbeatMs = heartbeatMs;
    this.endpoints = endpoints;

    this.isReal = true;
    this.mode = "real";
    this.client = null;
    this.connected = false;

    this._ws = null;
    this._heartbeatTimer = null;
    this._reconnectTimer = null;
    this._reconnectAttempts = 0;
    this._manualDisconnect = false;
  }

  async connect(client) {
    this.client = client;
    this._manualDisconnect = false;

    if (typeof this.fetchImpl !== "function") {
      throw new ConnectionError("No fetch implementation available", "TIKTOK_ACCOUNT_NO_FETCH");
    }

    const credentials = await this.client.auth.getValidCredentials().catch(() => null);
    const hasSession = Boolean(
      credentials?.accessToken ||
      credentials?.metadata?.cookie ||
      credentials?.metadata?.sessionId
    );

    if (!hasSession) {
      throw new AuthError(
        "Missing account credentials or session metadata",
        "TIKTOK_ACCOUNT_MISSING_SESSION"
      );
    }

    await this.#openWebSocket();
    this.connected = true;
    this._reconnectAttempts = 0;
    return true;
  }

  async disconnect() {
    this._manualDisconnect = true;
    this.connected = false;
    this.#stopHeartbeat();
    this.#clearReconnectTimer();

    if (this._ws) {
      try {
        this._ws.close(1000, "Client disconnect");
      } catch {}
      this._ws = null;
    }

    return true;
  }

  async #openWebSocket() {
    if (!this.wsUrl) {
      return;
    }

    if (typeof this.WebSocketImpl !== "function") {
      throw new ConnectionError(
        "No WebSocket implementation available. Install 'ws' or pass WebSocketImpl.",
        "TIKTOK_ACCOUNT_NO_WS"
      );
    }

    this.#stopHeartbeat();
    this.#clearReconnectTimer();

    const headers = await this.#buildHeaders();

    await new Promise((resolve, reject) => {
      let settled = false;
      const ws = new this.WebSocketImpl(this.wsUrl, { headers });
      this._ws = ws;

      ws.onopen = () => {
        this.#startHeartbeat();
        if (!settled) {
          settled = true;
          resolve();
        }
      };

      ws.onmessage = (event) => {
        const rawData = event?.data ?? event;
        this.#handleWsMessage(rawData);
      };

      ws.onerror = (err) => {
        this.client?.events?.emit?.("error", err);
        if (!settled) {
          settled = true;
          reject(
            new ConnectionError(
              err?.message || "WebSocket connection error",
              "TIKTOK_ACCOUNT_WS_ERROR"
            )
          );
        }
      };

      ws.onclose = () => {
        this.#stopHeartbeat();
        this._ws = null;
        if (!this._manualDisconnect && this.connected) {
          this.#scheduleWsReconnect();
        }
      };
    });
  }

  #startHeartbeat() {
    this.#stopHeartbeat();
    if (!this.heartbeatMs || this.heartbeatMs <= 0) return;

    this._heartbeatTimer = setInterval(() => {
      if (!this._ws || this._ws.readyState !== 1) return;
      try {
        if (typeof this._ws.ping === "function") {
          this._ws.ping();
        } else {
          this._ws.send(JSON.stringify({ type: "ping", ts: Date.now() }));
        }
      } catch {}
    }, this.heartbeatMs);

    if (typeof this._heartbeatTimer.unref === "function") {
      this._heartbeatTimer.unref();
    }
  }

  #stopHeartbeat() {
    if (this._heartbeatTimer) {
      clearInterval(this._heartbeatTimer);
      this._heartbeatTimer = null;
    }
  }

  #scheduleWsReconnect() {
    if (this._reconnectTimer || this._manualDisconnect) return;

    this._reconnectAttempts += 1;
    const delay = Math.min(1000 * 2 ** (this._reconnectAttempts - 1), 30000);

    this._reconnectTimer = setTimeout(async () => {
      this._reconnectTimer = null;
      if (this._manualDisconnect || !this.connected) return;
      try {
        await this.#openWebSocket();
        this._reconnectAttempts = 0;
      } catch (error) {
        this.client?.events?.emit?.("error", error);
        this.#scheduleWsReconnect();
      }
    }, delay);

    if (typeof this._reconnectTimer.unref === "function") {
      this._reconnectTimer.unref();
    }
  }

  #clearReconnectTimer() {
    if (this._reconnectTimer) {
      clearTimeout(this._reconnectTimer);
      this._reconnectTimer = null;
    }
  }

  #handleWsMessage(rawData) {
    console.log("[WS RAW DATA]", rawData);
    const parsed = this.#parseIncomingFrame(rawData);
    if (!parsed) return;

    if (Array.isArray(parsed)) {
      for (const item of parsed) {
        this.pushIncomingMessage(item);
      }
      return;
    }

    this.pushIncomingMessage(parsed);
  }

  #parseIncomingFrame(rawData) {
    try {
      const text =
        typeof rawData === "string"
          ? rawData
          : Buffer.isBuffer(rawData)
            ? rawData.toString("utf8")
            : rawData instanceof ArrayBuffer
              ? Buffer.from(rawData).toString("utf8")
              : null;

      if (text && (text.trim().startsWith("{") || text.trim().startsWith("["))) {
        const json = JSON.parse(text);
        if (json?.type === "pong" || json?.type === "ping") return null;
        return json?.payload ?? json;
      }
    } catch {}

    return null;
  }

  async #buildHeaders() {
    const credentials = this.client
      ? await this.client.auth.getValidCredentials().catch(() => null)
      : null;

    const headers = {
      "Content-Type": "application/json",
      "User-Agent":
        credentials?.metadata?.userAgent ||
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      "Origin": "https://www.tiktok.com",
      "Referer": "https://www.tiktok.com/"
    };

    if (credentials?.accessToken) {
      headers.Authorization = `${credentials.tokenType ?? "Bearer"} ${credentials.accessToken}`;
    }

    if (credentials?.metadata?.cookie) {
      headers.Cookie = credentials.metadata.cookie;
    }

    return headers;
  }

  async sendMessage({ chatId, text, type = "text", replyToId = null }) {
    if (!this.connected) {
      throw new ConnectionError("Transport is not connected", "TIKTOK_ACCOUNT_NOT_CONNECTED");
    }

    const headers = await this.#buildHeaders();
    const url = `${this.baseUrl.replace(/\/+$/, "")}${this.endpoints.sendMessage}`;

    const response = await this.fetchImpl(url, {
      method: "POST",
      headers,
      body: JSON.stringify({
        chat_id: chatId,
        text,
        message_type: type,
        reply_to_id: replyToId
      })
    });

    if (!response.ok) {
      throw new ConnectionError(
        `TikTok sendMessage failed with status ${response.status}`,
        "TIKTOK_ACCOUNT_SEND_FAILED",
        { status: response.status }
      );
    }

    const data = await response.json().catch(() => ({}));
    return {
      id: data?.message_id ?? data?.id ?? `tt_acc_${Date.now()}`,
      sender: data?.sender_id ?? "account_bot",
      timestamp: Date.now()
    };
  }

  async getUser(userId) {
    if (!this.connected) {
      throw new ConnectionError("Transport is not connected", "TIKTOK_ACCOUNT_NOT_CONNECTED");
    }

    const headers = await this.#buildHeaders();
    const url = `${this.baseUrl.replace(/\/+$/, "")}${this.endpoints.getUser}?secUid=${encodeURIComponent(userId)}`;

    const response = await this.fetchImpl(url, {
      method: "GET",
      headers
    });

    if (!response.ok) {
      throw new ConnectionError(
        `TikTok getUser failed with status ${response.status}`,
        "TIKTOK_ACCOUNT_USER_FAILED",
        { status: response.status }
      );
    }

    const data = await response.json().catch(() => ({}));
    const user = data?.userInfo?.user ?? data?.user ?? data;

    return {
      id: user?.id ?? user?.secUid ?? userId,
      username: user?.uniqueId ?? user?.username ?? String(userId),
      displayName: user?.nickname ?? user?.displayName ?? `Usuario ${userId}`,
      avatarUrl: user?.avatarThumb ?? user?.avatarUrl ?? null
    };
  }

  pushIncomingMessage(rawPayload) {
    if (!this.client || !this.connected) {
      return null;
    }

    return this.client.messages.handleIncomingMessage({
      id: rawPayload.id,
      sender: rawPayload.sender,
      chat: rawPayload.chat,
      body: rawPayload.body,
      type: rawPayload.type ?? "text",
      timestamp: rawPayload.timestamp ?? Date.now()
    });
  }
}

export { TikTokAccountTransport };
