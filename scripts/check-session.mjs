import { FileStorage, SessionManager } from "../src/index.mjs";

const [, , filePath, sessionId = "default"] = process.argv;

if (!filePath) {
  console.error("Usage: node scripts/check-session.mjs <file.json> [sessionId]");
  process.exit(1);
}

const storage = new FileStorage(filePath);
const manager = new SessionManager({ storage });
const session = await manager.load(sessionId);

if (!session) {
  console.log(`No session found for "${sessionId}" in ${filePath}`);
  process.exit(0);
}

console.log({
  sessionId: session.sessionId,
  createdAt: session.createdAt,
  updatedAt: session.updatedAt,
  hasAccessToken: Boolean(session.credentials?.accessToken),
  expiresAt: session.credentials?.expiresAt ?? null
});
