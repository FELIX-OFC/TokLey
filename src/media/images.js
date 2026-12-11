import { PermissionError, ValidationError } from "../core/errors.js";
import { FileHelper } from "./files.js";

const ALLOWED_IMAGE_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif"
]);

class ImageHandler {
  constructor(options = {}) {
    const {
      transport = null,
      maxBytes = 10 * 1024 * 1024
    } = options;

    this.transport = transport;
    this.maxBytes = maxBytes;
  }

  async prepareImage(input) {
    const resolved = await FileHelper.resolveInput(input, this.maxBytes);
    if (!ALLOWED_IMAGE_MIMES.has(resolved.mimeType)) {
      throw new ValidationError(
        `Unsupported image MIME type: ${resolved.mimeType}`,
        "IMAGE_UNSUPPORTED_TYPE"
      );
    }
    return {
      kind: "image",
      ...resolved
    };
  }

  async sendImage(chatId, input, options = {}) {
    if (!chatId || typeof chatId !== "string") {
      throw new ValidationError("chatId must be a non-empty string");
    }

    const prepared = await this.prepareImage(input);

    if (!this.transport || typeof this.transport.sendImage !== "function") {
      throw new PermissionError(
        "No active transport configured for sending images",
        "IMAGE_TRANSPORT_UNAVAILABLE"
      );
    }

    return this.transport.sendImage({
      chatId,
      ...prepared,
      caption: options.caption ?? null
    });
  }
}
export { ImageHandler, ALLOWED_IMAGE_MIMES };
