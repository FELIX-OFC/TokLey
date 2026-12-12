import test from "node:test";
import assert from "node:assert/strict";
import { TokLeys, MemoryStorage } from "../src/index.mjs";
import { MockTransport } from "../adapters/mock-transport.js";
import { WebhookTransport } from "../adapters/webhook-transport.js";
import { TikTokAccountTransport } from "../adapters/tiktok-account-transport.js";

test("getConnectionMode distinguishes simulated, webhook and real transports", () => {
  const simulatedClient = new TokLeys({ storage: new MemoryStorage() });
  assert.equal(simulatedClient.getConnectionMode(), "simulated");

  const mockClient = new TokLeys({
    transport: new MockTransport(),
    storage: new MemoryStorage()
  });
  assert.equal(mockClient.getConnectionMode(), "simulated");

  const webhookClient = new TokLeys({
    transport: new WebhookTransport({ endpointUrl: "https://example.com/hook" }),
    storage: new MemoryStorage()
  });
  assert.equal(webhookClient.getConnectionMode(), "webhook");

  const realClient = new TokLeys({
    transport: new TikTokAccountTransport(),
    storage: new MemoryStorage()
  });
  assert.equal(realClient.getConnectionMode(), "real");
});
