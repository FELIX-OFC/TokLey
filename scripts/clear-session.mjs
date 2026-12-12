import { FileStorage, SessionManager } from "../src/index.mjs";

const [, , filePath, sessionId = "default"] = process.argv;

if (!filePath) {
  console.error("Usage: node scripts/clear-session.mjs <file.json> [sessionId]");
  process.exit(1);
}

const storage = new FileStorage(filePath);
const manager = new SessionManager({ storage });
await manager.clear(sessionId);

console.log(`Cleared session "${sessionId}" from ${filePath}`);
