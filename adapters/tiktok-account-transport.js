import { ConnectionError, AuthError } from "../src/core/errors.js";

class TikTokAccountTransport {
  constructor(options = {}) {
    const {
      baseUrl = "https://www.tiktok.com",
      fetchImpl = globalThis.fetch ?? null,
      endpoints = {
        sendMessage: "/api/im/send/",
        getUser: "/api/user/detail/",
        pollMessages: "/api/im/inbox/"
      }
    } = options;

    this.baseUrl = baseUrl;
    this.fetchImpl = fetchImpl;
    this.endpoints = endpoints;
    this.isReal = true;
    this.mode = "real";
    this.client = null;
    this.connected = false;
  }

  async connect(client) {
    this.client = client;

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

    this.connected = true;
    return true;
  }

  async disconnect() {
    this.connected = false;
    return true;
  }

  async #buildHeaders() {
    const credentials = this.client
      ? await this.client.auth.getValidCredentials().catch(() => null)
      : null;

    const headers = {
      "Content-Type": "application/json",
      "User-Agent":
        credentials?.metadata?.userAgent ||
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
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
