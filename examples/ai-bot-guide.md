# Guia Rapida para Crear un Bot con TokLeys (Humanos e IA)

Esta guia resume las reglas clave de TokLeys para construir un bot en Node.js (`>= 18.0.0`) de forma limpia y predecible.

## Reglas fundamentales

1. **Importacion:**
   - ESM: `import { TokLeys, FileStorage, SqliteStorage, MemoryStorage, VideoDownloader } from "tokleys";`
   - CommonJS: `const { loadTokLeys } = require("tokleys");` y luego `const { TokLeys, ... } = await loadTokLeys();`
2. **Almacenamiento:**
   - Usa `FileStorage("./sessions/bot.json")` para persistencia simple en archivo JSON.
   - Usa `SqliteStorage({ db })` cuando prefieras base SQLite.
   - Usa `MemoryStorage()` para pruebas o sesiones volatiles.
3. **Ciclo de vida y eventos:**
   - Registra listeners (`ready`, `message`, `message_received`, `disconnected`, `connection_state`, `error`) antes de llamar a `await client.connect()`.
   - Responde mensajes entrantes con `await message.reply("texto")` o envia mensajes directos con `await client.sendMessage(chatId, content)`.
4. **Transporte:**
   - TokLeys no crea cuentas ni impone un protocolo rigido: conecta una cuenta existente mediante `client.auth.setCredentials(...)` y el adaptador `transport` que inyectes.
