import { ValidationError } from "../core/errors.js";

class Message {
  constructor(data = {}, sendReplyFn = null) {
    if (!data || typeof data !== "object") {
      throw new ValidationError("Message payload must be a non-null object");
    }

    this.id = data.id ?? null;
    this.sender = data.sender ?? null;
    this.chat = data.chat ?? null;
    this.body = data.body ?? "";
    this.type = data.type ?? "text";
    this.timestamp = typeof data.timestamp === "number" ? data.timestamp : Date.now();
    this.raw = data.raw ?? data;
    this._sendReplyFn = typeof sendReplyFn === "function" ? sendReplyFn : null;
  }

  async reply(content) {
    if (!this._sendReplyFn) {
      throw new ValidationError("Reply handler is not bound to this message");
    }
    return this._sendReplyFn(this, content);
  }

  toJSON() {
    return {
      id: this.id,
      sender: this.sender,
      chat: this.chat,
      body: this.body,
      type: this.type,
      timestamp: this.timestamp
    };
  }
}

export { Message };
