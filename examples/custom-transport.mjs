import { TokLeys, MemoryStorage } from "../src/index.mjs";
import { MockTransport } from "../adapters/mock-transport.js";

const transport = new MockTransport({ botId: "tokleys_bot" });
const client = new TokLeys({
  transport,
  storage: new MemoryStorage(),
  sessionId: "demo_transport"
});

client.on("ready", () => {
  console.log("Bot listo con MockTransport");
  transport.simulateIncomingMessage({
    id: "m_101",
    sender: "u_200",
    chat: "c_200",
    body: "!ping",
    timestamp: Date.now()
  });
});

client.on("message", async (message) => {
  if (message.body === "!ping") {
    const reply = await message.reply("Pong desde MockTransport!");
    console.log("Respuesta enviada:", reply.toJSON());
  }
});

await client.connect();
