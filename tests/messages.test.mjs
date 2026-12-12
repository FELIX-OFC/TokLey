import test from "node:test";
import assert from "node:assert/strict";
import { TokLeys, MemoryStorage } from "../src/index.mjs";
import { MockTransport } from "../adapters/mock-transport.js";

test("TokLeys receives incoming messages, deduplicates by id and replies", async () => {
  const transport = new MockTransport({ botId: "bot_test" });
  const client = new TokLeys({
    transport,
    storage: new MemoryStorage(),
    sessionId: "msg_test"
  });

  const received = [];
  client.on("message", async (message) => {
    received.push(message.body);
    if (message.body === "!ping") {
      await message.reply("Pong!");
    }
  });

  await client.connect();

  transport.simulateIncomingMessage({
    id: "dup_1",
    sender: "user_1",
    chat: "chat_1",
    body: "!ping",
    timestamp: Date.now()
  });

  transport.simulateIncomingMessage({
    id: "dup_1",
    sender: "user_1",
    chat: "chat_1",
    body: "!ping",
    timestamp: Date.now()
  });

  await new Promise((resolve) => setTimeout(resolve, 20));

  assert.deepEqual(received, ["!ping"]);
  assert.equal(transport.sentMessages.length, 1);
  assert.equal(transport.sentMessages[0].body, "Pong!");
});
