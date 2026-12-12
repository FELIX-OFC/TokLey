# Arquitectura de TokLeys

TokLeys esta organizado en modulos independientes dentro de `src/` que se comunican mediante inyeccion de dependencias y un bus de eventos interno.

## Capas principales

1. **Nucleo (`src/core/`)**
   - `client.js`: Orquesta `AuthManager`, `MessageService`, `ConversationStore`, `ImageHandler`, `VideoHandler`, `UserService`, `ConnectionManager` y `SyncQueue`.
   - `connection.js`: Controla los estados `disconnected`, `connecting`, `connected` y `reconnecting` con reconexion exponencial acotada.
   - `events.js`: Bus de eventos (`EventBus`) con soporte para `on`, `once`, `off`, `emit` y deduplicacion por clave con ventana temporal.
   - `errors.js`: Jerarquia de errores tipados (`TokLeysError`, `AuthError`, `SessionError`, `ConnectionError`, `PermissionError`, `ValidationError`).

2. **Autenticacion y almacenamiento (`src/auth/`)**
   - `auth.js`: Administra credenciales, expiracion (`expiresAt`) y renovacion mediante `refreshHandler`.
   - `session.js`: Serializa y valida la estructura de sesion (`sessionId`, `credentials`, `createdAt`, `updatedAt`).
   - `storage.js` y `storage-sqlite.js`: Persistencia en memoria (`MemoryStorage`), archivo JSON (`FileStorage`) o base SQLite (`SqliteStorage`).

3. **Mensajeria (`src/messages/`)**
   - `message.js`: Representa cada mensaje normalizado e incluye `message.reply(content)` y `message.toJSON()`.
   - `conversations.js`: Almacena conversaciones activas y su historial en memoria.
   - `messages.js`: Normaliza mensajes entrantes, evita duplicados, guarda historial y despacha envios al `transport`.

4. **Multimedia, usuarios, tiempo real y descargas**
   - `src/media/`: `FileHelper`, `ImageHandler` y `VideoHandler`.
   - `src/users/`: `UserService` con normalizacion de perfiles y cache con TTL.
   - `src/realtime/`: `RealtimeSocket` (WebSocket) y `SyncQueue` (concurrencia e intervalo minimo entre tareas).
   - `src/downloader/`: `VideoDownloader` desacoplado mediante `provider`.
