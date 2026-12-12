import { ConnectionError, ValidationError } from "../src/core/errors.js";

class WebhookTransport {
  constructor(options = {}) {
    const {
      endpointUrl = null,
      headers = {},
      fetchImpl = globalThis.fetch ?? null
    } = options;

    this.endpointUrl = endpointUrl;
    this.headers = headers;
    this.fetchImpl = fetchImpl;
    this.client = null;
    this.connected = false;
  }

  #ensureEndpoint() {
    if (!this.endpointUrl || typeof this.endpointUrl !== "string") {
      throw new ValidationError("WebhookTransport requires a valid endpointUrl", "WEBHOOK_MISSING_URL");
    }
    if (typeof this.fetchImpl !== "function") {
      throw new ConnectionError("No fetch implementation available", "WEBHOOK_NO_FETCH");
    }
  }

  async connect(client) {
    this.#ensureEndpoint();
    this.client = client;
    this.connected = true;
    return true;
  }

  async disconnect() {
    this.connected = false;
    return true;
  }

  async #post(pathSuffix, body) {
    this.#ensureEndpoint();
    const creds = this.client ? await this.client.auth.getValidCredentials().catch(() => null) : null;
    const authHeaders = creds?.accessToken
      ? { Authorization: `${creds.tokenType ?? "Bearer"} ${creds.accessToken}` }
      : {};

    const target = `${this.endpointUrl.replace(/\/+$/, "")}${pathSuffix}`;
    const response = await this.fetchImpl(target, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders,
        ...this.headers
      },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      throw new ConnectionError(`Webhook request failed with status ${response.status}`, "WEBHOOK_HTTP_ERROR", {
        status: response.status
      });
    }

    const contentType = response.headers?.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      return response.json();
    }
    return {};
  }

  async sendMessage({ chatId, text, type = "text", replyToId = null }) {
    const data = await this.#post("/messages/send", {
      chatId,
      text,
      type,
      replyToId
    });
    return {
      id: data.id ?? `wh_msg_${Date.now()}`,
      sender: data.sender ?? "bot",
      timestamp: data.timestamp ?? Date.now()
    };
  }

  async sendImage({ chatId, buffer, mimeType, size, caption = null }) {
    const data = await this.#post("/media/image", {
      chatId,
      mimeType,
      size,
      caption,
      base64: Buffer.isBuffer(buffer) ? buffer.toString("base64") : null
    });
    return {
      id: data.id ?? `wh_img_${Date.now()}`,
      sender: data.sender ?? "bot",
      timestamp: data.timestamp ?? Date.now()
    };
  }

  async sendVideo({ chatId, buffer, mimeType, size, caption = null }) {
    const data = await this.#post("/media/video", {
      chatId,
      mimeType,
      size,
      caption,
      base64: Buffer.isBuffer(buffer) ? buffer.toString("base64") : null
    });
    return {
      id: data.id ?? `wh_vid_${Date.now()}`,
      sender: data.sender ?? "bot",
      timestamp: data.timestamp ?? Date.now()
    };
  }

  async getUser(userId) {
    return this.#post("/users/lookup", { userId });
  }
}

export { WebhookTransport };
