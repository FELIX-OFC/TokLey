import test from "node:test";
import assert from "node:assert/strict";
import { AuthManager, MemoryStorage, AuthError } from "../src/index.mjs";

test("AuthManager saves and loads session credentials using provided storage", async () => {
  const storage = new MemoryStorage();
  const auth = new AuthManager({ storage, sessionId: "cuenta_test" });

  await auth.setCredentials({
    accessToken: "tok_123",
    expiresAt: Date.now() + 60000
  });

  const auth2 = new AuthManager({ storage, sessionId: "cuenta_test" });
  const creds = await auth2.getValidCredentials();
  assert.equal(creds.accessToken, "tok_123");
});

test("AuthManager throws AuthError when credentials are expired without refreshHandler", async () => {
  const auth = new AuthManager({
    storage: new MemoryStorage(),
    sessionId: "expired_bot"
  });

  await auth.setCredentials({
    accessToken: "old_tok",
    expiresAt: Date.now() - 1000
  });

  await assert.rejects(() => auth.getValidCredentials(), AuthError);
});
