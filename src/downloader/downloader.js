import { PermissionError, ValidationError } from "../core/errors.js";

class VideoDownloader {
  constructor(options = {}) {
    const {
      provider = null,
      fetchImpl = globalThis.fetch ?? null
    } = options;

    this.provider = provider;
    this.fetchImpl = fetchImpl;
  }

  static validateUrl(url) {
    if (!url || typeof url !== "string") {
      throw new ValidationError("A valid video URL is required", "DOWNLOADER_INVALID_URL");
    }
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      throw new ValidationError("Malformed video URL", "DOWNLOADER_MALFORMED_URL");
    }
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      throw new ValidationError("Only HTTP/HTTPS URLs are supported", "DOWNLOADER_UNSUPPORTED_PROTOCOL");
    }
    return parsed.toString();
  }

  async downloadVideo(url, options = {}) {
    const normalizedUrl = VideoDownloader.validateUrl(url);

    if (this.provider && typeof this.provider.download === "function") {
      return this.provider.download(normalizedUrl, options);
    }

    throw new PermissionError(
      "No video download provider configured. Provide a compatible provider adapter.",
      "DOWNLOADER_NO_PROVIDER"
    );
  }
}

export { VideoDownloader };
