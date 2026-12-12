class MemoryBusTransport {
  constructor(options = {}) {
    const {
      bus = new Map(),
      channel = "default_channel",
      botId = "bot_bus"
    } = options;

    this.bus = bus;
    this.channel = channel;
    this.botId = botId;
    this.client = null;
    this.connected = false;
  }

  #getQueue() {
    if (!this.bus.has(this.channel)) {
      this.bus.set(this.channel, []);
    }
    return this.bus.get(this.channel);
  }

  async connect(client) {
    this.client = client;
    this.connected = true;
    return true;
  }

  async disconnect() {
    this.connected = false;
    return true;
  }

  async sendMessage({ chatId, text, type = "text", replyToId = null }) {
    const payload = {
      id: `bus_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      sender: this.botId,
      chat: chatId,
      body: text,
      type,
      replyToId,
      timestamp: Date.now()
    };
    this.#getQueue().push(payload);
    return payload;
  }

  async sendImage({ chatId, size, mimeType, caption = null }) {
    const payload = {
      id: `bus_img_${Date.now()}`,
      sender: this.botId,
      chat: chatId,
      type: "image",
      size,
      mimeType,
      caption,
      timestamp: Date.now()
    };
    this.#getQueue().push(payload);
    return payload;
  }

  async sendVideo({ chatId, size, mimeType, caption = null }) {
    const payload = {
      id: `bus_vid_${Date.now()}`,
      sender: this.botId,
      chat: chatId,
      type: "video",
      size,
      mimeType,
      caption,
      timestamp: Date.now()
    };
    this.#getQueue().push(payload);
    return payload;
  }

  async getUser(userId) {
    return {
      id: userId,
      username: `bus_user_${userId}`,
      displayName: `Usuario ${userId}`,
      avatarUrl: null
    };
  }

  flushToClient() {
    if (!this.client) {
      return [];
    }
    const queue = this.#getQueue();
    const delivered = [];
    while (queue.length > 0) {
      const item = queue.shift();
      const msg = this.client.messages.handleIncomingMessage(item);
      if (msg) {
        delivered.push(msg);
      }
    }
    return delivered;
  }
}

export { MemoryBusTransport };
