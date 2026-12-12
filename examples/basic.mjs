import { TokLeys, FileStorage } from "../src/index.mjs";

const client = new TokLeys({
  storage: new FileStorage("./sessions/tokleys-session.json"),
  sessionId: "default"
});

client.on("ready", () => {
  console.log("TokLeys ready");
});

client.on("message", async (message) => {
  if (message.body === "!ping") {
    await message.reply("Pong!");
  }
});

client.on("disconnected", () => {
  console.log("TokLeys disconnected");
});

client.on("error", (error) => {
  console.error("TokLeys error:", error.code, error.message);
});

await client.connect();
