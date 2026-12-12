import { DatabaseSync } from "node:sqlite";
import { FileStorage, SqliteStorage } from "../src/index.mjs";

const [, , filePath, sqlitePath, sessionId = "default"] = process.argv;

if (!filePath || !sqlitePath) {
  console.error("Usage: node scripts/migrate-file-to-sqlite.mjs <file.json> <db.sqlite> [sessionId]");
  process.exit(1);
}

const fileStorage = new FileStorage(filePath);
const db = new DatabaseSync(sqlitePath);
const sqliteStorage = new SqliteStorage({ db });

const sessionKey = `session:${sessionId}`;
const data = await fileStorage.get(sessionKey);

if (!data) {
  console.error(`No session found for key "${sessionKey}" in ${filePath}`);
  process.exit(1);
}

await sqliteStorage.set(sessionKey, data);
console.log(`Migrated "${sessionKey}" from ${filePath} to ${sqlitePath}`);
