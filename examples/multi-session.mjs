import { TokLeys, FileStorage } from "../src/index.mjs";
import { MockTransport } from "../adapters/mock-transport.js";

const storage = new FileStorage("./sessions/multi-sessions.json");

const botA = new TokLeys({
  transport: new MockTransport({ botId: "bot_alpha" }),
  storage,
  sessionId: "cuenta_alpha"
});

const botB = new TokLeys({
  transport: new MockTransport({ botId: "bot_beta" }),
  storage,
  sessionId: "cuenta_beta"
});

botA.on("ready", () => {
  console.log("Bot Alpha listo");
});

botB.on("ready", () => {
  console.log("Bot Beta listo");
});

await Promise.all([botA.connect(), botB.connect()]);
