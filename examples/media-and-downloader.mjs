```javascript
import { TokLeys, MemoryStorage, VideoDownloader } from "../src/index.mjs";
import { MockTransport } from "../adapters/mock-transport.js";

const transport = new MockTransport({ botId: "tokleys_media_bot" });
const client = new TokLeys({
  transport,
  storage: new MemoryStorage(),
  sessionId: "media_demo"
});

const downloader = new VideoDownloader({
  provider: {
    async download(url) {
      return {
        sourceUrl: url,
        status: "ready",
        buffer: Buffer.from("sample-video-bytes")
      };
    }
  }
});

await client.connect();

const imgResult = await client.images.sendImage(
  "chat_01",
  { buffer: Buffer.from("sample-image"), mimeType: "image/png" },
  { caption: "Imagen de prueba" }
);

const vidResult = await client.videos.sendVideo(
  "chat_01",
  { buffer: Buffer.from("sample-video"), mimeType: "video/mp4" },
  { caption: "Video de prueba" }
);

const dlResult = await downloader.downloadVideo("https://www.tiktok.com/@demo/video/123456");

console.log({ imgResult, vidResult, dlResult });
```
