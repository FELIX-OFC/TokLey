class MockTransport {
  constructor(options = {}) {
    const {
      botId = "bot_tokleys",
      users = new Map()
    } = options;

    this.botId = botId;
    this.users = users;
    this.client = null;
    this.connected = false;
    this.sentMessages = [];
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
    const record = {
      id: `mock_msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      sender: this.botId,
      chat: chatId,
      body: text,
      type,
      replyToId,
      timestamp: Date.now()
    };
    this.sentMessages.push(record);
    return record;
  }

  async sendImage({ chatId, size, mimeType, caption = null }) {
    return {
      id: `mock_img_${Date.now()}`,
      sender: this.botId,
      chat: chatId,
      type: "image",
      size,
      mimeType,
      caption,
      timestamp: Date.now()
    };
  }

  async sendVideo({ chatId, size, mimeType, caption = null }) {
    return {
      id: `mock_vid_${Date.now()}`,
      sender: this.botId,
      chat: chatId,
      type: "video",
      size,
      mimeType,
      caption,
      timestamp: Date.now()
    };
  }

  async getUser(userId) {
    if (this.users.has(userId)) {
      return this.users.get(userId);
    }
    return {
      id: userId,
      username: `user_${userId}`,
      displayName: `Usuario ${userId}`,
      avatarUrl: null
    };
  }

  simulateIncomingMessage(payload) {
    if (!this.client) {
      return null;
    }
    return this.client.messages.handleIncomingMessage({
      id: payload.id ?? `in_${Date.now()}`,
      sender: payload.sender ?? "user_demo",
      chat: payload.chat ?? "chat_demo",
      body: payload.body ?? "",
      type: payload.type ?? "text",
      timestamp: payload.timestamp ?? Date.now()
    });
  }
}

export { MockTransport };
