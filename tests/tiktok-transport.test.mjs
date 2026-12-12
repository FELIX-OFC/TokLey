import test from "node:test";
import assert from "node:assert/strict";
import { TokLeys, MemoryStorage, AuthError } from "../src/index.mjs";
import { TikTokAccountTransport } from "../adapters/tiktok-account-transport.js";

test("TikTokAccountTransport fails with AuthError when no account session exists", async () => {
  const client = new TokLeys({
    transport: new TikTokAccountTransport({
      fetchImpl: async () => ({ ok: true, json: async () => ({}) })
    }),
    storage: new MemoryStorage(),
    sessionId: "no_auth_account"
  });

  await assert.rejects(() => client.connect(), AuthError);
});

test("TikTokAccountTransport connects and sends message with account credentials", async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    return {
      ok: true,
      json: async () => ({ message_id: "real_123", sender_id: "bot_acc" })
    };
  };

  const client = new TokLeys({
    transport: new TikTokAccountTransport({ fetchImpl }),
    storage: new MemoryStorage(),
    sessionId: "real_account"
  });

  await client.auth.setCredentials({
    metadata: { cookie: "sessionid=abc123; sid_tt=xyz789" }
  });

  await client.connect();
  const sent = await client.sendMessage("chat_real_1", "Hola desde TokLeys");

  assert.equal(client.getConnectionMode(), "real");
  assert.equal(sent.id, "real_123");
  assert.equal(calls.length, 1);
});
