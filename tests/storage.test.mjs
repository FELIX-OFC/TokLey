import test from "node:test";
import assert from "node:assert/strict";
import { MemoryStorage, FileStorage, SqliteStorage } from "../src/index.mjs";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("MemoryStorage stores, reads, checks and deletes values", async () => {
  const storage = new MemoryStorage();
  await storage.set("k1", { ok: true });

  assert.equal(await storage.has("k1"), true);
  assert.deepEqual(await storage.get("k1"), { ok: true });

  await storage.delete("k1");
  assert.equal(await storage.has("k1"), false);
  assert.equal(await storage.get("k1"), null);
});

test("FileStorage persists data across instances", async () => {
  const dir = mkdtempSync(join(tmpdir(), "tokleys-file-"));
  const filePath = join(dir, "sessions.json");

  try {
    const s1 = new FileStorage(filePath);
    await s1.set("session:bot1", { token: "abc" });

    const s2 = new FileStorage(filePath);
    assert.deepEqual(await s2.get("session:bot1"), { token: "abc" });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("SqliteStorage persists and overwrites session keys", async () => {
  const store = new Map();
  const mockDb = {
    exec() {},
    prepare(sql) {
      if (sql.includes("SELECT")) {
        return {
          get(key) {
            const payload = store.get(key);
            return payload ? { payload } : null;
          }
        };
      }
      if (sql.includes("INSERT")) {
        return {
          run(key, payload) {
            store.set(key, payload);
          }
        };
      }
      if (sql.includes("DELETE")) {
        return {
          run(key) {
            store.delete(key);
          }
        };
      }
      return {};
    }
  };

  const sqlite = new SqliteStorage({ db: mockDb });
  await sqlite.set("session:s1", { step: 1 });
  await sqlite.set("session:s1", { step: 2 });

  assert.deepEqual(await sqlite.get("session:s1"), { step: 2 });
  assert.equal(await sqlite.has("session:s1"), true);

  await sqlite.delete("session:s1");
  assert.equal(await sqlite.has("session:s1"), false);
});
