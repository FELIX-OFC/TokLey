import { PermissionError, ValidationError } from "../core/errors.js";
import { FileHelper } from "./files.js";

const ALLOWED_VIDEO_MIMES = new Set([
  "video/mp4",
  "video/quicktime",
  "video/webm"
]);

class VideoHandler {
  constructor(options = {}) {
    const {
      transport = null,
      maxBytes = 50 * 1024 * 1024
    } = options;

    this.transport = transport;
    this.maxBytes = maxBytes;
  }

  async prepareVideo(input) {
    const resolved = await FileHelper.resolveInput(input, this.maxBytes);
    if (!ALLOWED_VIDEO_MIMES.has(resolved.mimeType)) {
      throw new ValidationError(
        `Unsupported video MIME type: ${resolved.mimeType}`,
        "VIDEO_UNSUPPORTED_TYPE"
      );
    }
    return {
      kind: "video",
      ...resolved
    };
  }

  async sendVideo(chatId, input, options = {}) {
    if (!chatId || typeof chatId !== "string") {
      throw new ValidationError("chatId must be a non-empty string");
    }

    const prepared = await this.prepareVideo(input);

    if (!this.transport || typeof this.transport.sendVideo !== "function") {
      throw new PermissionError(
        "No active transport configured for sending videos",
        "VIDEO_TRANSPORT_UNAVAILABLE"
      );
    }

    return this.transport.sendVideo({
      chatId,
      ...prepared,
      caption: options.caption ?? null
    });
  }
}

export { VideoHandler, ALLOWED_VIDEO_MIMES };
