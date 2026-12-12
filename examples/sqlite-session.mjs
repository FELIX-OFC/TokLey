import { DatabaseSync } from "node:sqlite";
import { TokLeys, SqliteStorage } from "../src/index.mjs";

const db = new DatabaseSync("./sessions/tokleys.sqlite");
const storage = new SqliteStorage({ db });

const client = new TokLeys({
  storage,
  sessionId: "cuenta_sqlite"
});

client.on("ready", () => {
  console.log("TokLeys conectado con SqliteStorage");
});

client.on("message", async (message) => {
  if (message.body === "!ping") {
    await message.reply("Pong desde SQLite!");
  }
});

client.on("error", (error) => {
  console.error(error.code, error.message);
});

await client.connect();
