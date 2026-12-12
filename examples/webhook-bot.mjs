import { TokLeys, FileStorage } from "../src/index.mjs";
import { WebhookTransport } from "../adapters/webhook-transport.js";

const transport = new WebhookTransport({
  endpointUrl: "https://example.com/tokleys-bridge",
  headers: {
    "X-Bot-Source": "tokleys"
  }
});

const client = new TokLeys({
  transport,
  storage: new FileStorage("./sessions/webhook-session.json"),
  sessionId: "webhook_bot"
});

client.on("ready", () => {
  console.log("Bot conectado via WebhookTransport");
});

client.on("message", async (message) => {
  if (message.body === "!estado") {
    await message.reply("TokLeys activo y escuchando");
  }
});

client.on("error", (error) => {
  console.error("Error en webhook bot:", error.code, error.message);
});

await client.connect();
