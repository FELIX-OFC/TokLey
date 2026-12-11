import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { ValidationError } from "../core/errors.js";

const EXTENSION_MIME_MAP = Object.freeze({
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".mp4": "video/mp4",
  ".mov": "video/quicktime",
  ".webm": "video/webm"
});

class FileHelper {
  static inferMimeType(filePath = "") {
    if (typeof filePath !== "string" || !filePath) {
      return "application/octet-stream";
    }
    const ext = extname(filePath).toLowerCase();
    return EXTENSION_MIME_MAP[ext] ?? "application/octet-stream";
  }

  static async resolveInput(input, maxBytes = 25 * 1024 * 1024) {
    if (Buffer.isBuffer(input)) {
      if (input.byteLength > maxBytes) {
        throw new ValidationError("Media buffer exceeds maximum allowed size", "MEDIA_TOO_LARGE");
      }
      return {
        buffer: input,
        size: input.byteLength,
        mimeType: "application/octet-stream"
      };
    }

    if (typeof input === "string" && input.trim().length > 0) {
      const buffer = await readFile(input);
      if (buffer.byteLength > maxBytes) {
        throw new ValidationError("Media file exceeds maximum allowed size", "MEDIA_TOO_LARGE");
      }
      return {
        buffer,
        size: buffer.byteLength,
        mimeType: FileHelper.inferMimeType(input)
      };
    }

    if (input && typeof input === "object" && Buffer.isBuffer(input.buffer)) {
      if (input.buffer.byteLength > maxBytes) {
        throw new ValidationError("Media buffer exceeds maximum allowed size", "MEDIA_TOO_LARGE");
      }
      return {
        buffer: input.buffer,
        size: input.buffer.byteLength,
        mimeType: input.mimeType ?? "application/octet-stream"
      };
    }

    throw new ValidationError("Unsupported media input format", "MEDIA_INVALID_INPUT");
  }
}

export { FileHelper, EXTENSION_MIME_MAP };
