# TokLeys

Librería modular para Node.js (`>= 18.0.0`) inspirada en Baileys para construir bots, automatizaciones e integraciones orientadas a TikTok, sin depender de Python ni requerir Chromium/Puppeteer/Playwright en el núcleo.

Compatible tanto con **ESM (`import`)** como con **CommonJS (`require`)**.

---

## Estado del proyecto y transparencia técnica

- **Núcleo implementado (Estable):**
  - Arquitectura modular en JavaScript puro (`Node.js >= 18`).
  - Compatibilidad dual ESM y CommonJS (`src/index.mjs` y `src/index.cjs`).
  - Jerarquía centralizada de errores (`TokLeysError`, `AuthError`, `SessionError`, `ConnectionError`, `PermissionError`, `ValidationError`).
  - Persistencia desacoplada de sesiones (`MemoryStorage` y `FileStorage`).
  - Gestor de autenticación y renovación (`AuthManager`, `SessionManager`).
  - Máquina de estados de conexión con reconexión exponencial acotada (`ConnectionManager`).
  - Bus de eventos con deduplicación (`EventBus`).
  - Modelo de mensajes con `message.reply()` (`Message`, `MessageService`, `ConversationStore`).
  - Preparación y validación de imágenes y videos (`FileHelper`, `ImageHandler`, `VideoHandler`).
  - Cola con control de concurrencia y *rate limiting* (`SyncQueue`).
  - Envoltorio WebSocket (`RealtimeSocket`).

- **Experimental / Dependiente de transporte y autorización:**
  - **Mensajería directa (DM):** TikTok no dispone de una API pública abierta para controlar cuentas personales arbitrarias. La API oficial de mensajería empresarial (*Business Messaging API*) requiere aprobación y cuentas elegibles, mientras que las rutas web privadas no documentadas son experimentales y pueden cambiar o bloquearse. Por eso el transporte (`transport`) es inyectable.
  - **Descarga de videos (`VideoDownloader`):** Módulo independiente que requiere inyectar un `provider` compatible.
  - **Grupos y stickers:** Planificados para versiones futuras.

---

## Instalación

```bash
npm install tokleys
```

---

## Estructura del proyecto

```text
tokleys/
├── src/
│   ├── index.mjs                  # Punto de entrada ESM
│   ├── index.cjs                  # Punto de entrada CommonJS
│   ├── core/
│   │   ├── client.js              # Clase principal TokLeys
│   │   ├── connection.js          # Estados y reconexión controlada
│   │   ├── events.js              # Bus de eventos con deduplicación
│   │   └── errors.js              # Jerarquía de errores
│   ├── auth/
│   │   ├── auth.js                # Gestión de credenciales y refresh
│   │   ├── session.js             # Ciclo de vida y expiración de sesión
│   │   └── storage.js             # Almacenamiento en memoria y archivo JSON
│   ├── messages/
│   │   ├── message.js             # Objeto Message y reply()
│   │   ├── messages.js            # Servicio de envío y recepción
│   │   └── conversations.js       # Historial y estado de chats
│   ├── media/
│   │   ├── files.js               # Resolución de buffers y tipos MIME
│   │   ├── images.js              # Validación y envío de imágenes
│   │   └── videos.js              # Validación y envío de videos
│   ├── users/
│   │   └── users.js               # Normalización y caché de usuarios
│   ├── realtime/
│   │   ├── websocket.js           # Cliente WebSocket envolvente
│   │   └── synchronization.js     # Cola con límite de tasa y concurrencia
│   └── downloader/
│       └── downloader.js          # Módulo independiente de descargas
└── examples/
    └── basic.mjs                  # Ejemplo inicial de cliente
```

---

## Uso rápido

### ESM (`import`)

```javascript
import { TokLeys, FileStorage } from "tokleys";

const client = new TokLeys({
  storage: new FileStorage("./sessions/default.json"),
  sessionId: "default"
});

client.on("ready", () => {
  console.log("TokLeys conectado");
});

client.on("message", async (message) => {
  if (message.body === "!ping") {
    await message.reply("Pong!");
  }
});

client.on("error", (error) => {
  console.error(error.code, error.message);
});

await client.connect();
```

### CommonJS (`require`)

```javascript
const { loadTokLeys } = require("tokleys");

async function main() {
  const { TokLeys, FileStorage } = await loadTokLeys();

  const client = new TokLeys({
    storage: new FileStorage("./sessions/default.json"),
    sessionId: "default"
  });

  client.on("message", async (message) => {
    if (message.body === "!ping") {
      await message.reply("Pong!");
    }
  });

  await client.connect();
}

main();
```

---

## Documentación de la API

### `new TokLeys(options)`

Opciones principales:
- `transport`: Objeto adaptador encargado de la comunicación real (`connect`, `disconnect`, `sendMessage`, `sendImage`, `sendVideo`, `getUser`).
- `storage`: Instancia de `MemoryStorage` (por defecto) o `FileStorage`.
- `sessionId`: Identificador de sesión (`"default"` por defecto).
- `refreshHandler`: Función asíncrona `(credentials) => newCredentials` ejecutada cuando expira la sesión.
- `maxReconnectAttempts`: Máximo de intentos de reconexión (`5` por defecto).
- `baseReconnectDelayMs`: Espera inicial entre reintentos en ms (`1000` por defecto).
- `maxReconnectDelayMs`: Espera máxima entre reintentos en ms (`30000` por defecto).
- `queueConcurrency`: Tareas simultáneas permitidas (`1` por defecto).
- `queueMinIntervalMs`: Intervalo mínimo entre operaciones en ms (`250` por defecto).

Métodos del cliente:
- `client.on(event, handler)` / `client.once(event, handler)` / `client.off(event, handler)`
- `client.connect()`
- `client.disconnect(reason)`
- `client.sendMessage(chatId, content)`
- `client.getUser(userId, options)`
- `client.getConversations()`
- `client.getHistory(chatId, limit)`

### Eventos disponibles

- `ready`: El cliente pasó al estado `connected`.
- `disconnected`: El cliente pasó al estado `disconnected`.
- `connection_state`: Cambio de estado (`disconnected`, `connecting`, `connected`, `reconnecting`).
- `message` / `message_received`: Nuevo mensaje entrante (instancia de `Message`).
- `error`: Error controlado en alguna operación del cliente.

### Objeto `Message`

- `message.id`: ID del mensaje.
- `message.sender`: Remitente.
- `message.chat`: ID de la conversación.
- `message.body`: Texto del mensaje.
- `message.type`: Tipo de contenido (`"text"`, etc.).
- `message.timestamp`: Marca temporal en milisegundos.
- `await message.reply(content)`: Responde en el mismo chat enlazando `replyToId`.

### Módulos adicionales

- **Autenticación y sesiones:** `AuthManager`, `SessionManager`, `MemoryStorage`, `FileStorage`.
- **Multimedia:** `FileHelper`, `ImageHandler`, `VideoHandler`.
- **Usuarios y tiempo real:** `UserService`, `RealtimeSocket`, `SyncQueue`.
- **Descargas:** `VideoDownloader` (`new VideoDownloader({ provider })`).

---

## Conectar un transporte personalizado

```javascript
const transport = {
  async connect(client) {},
  async disconnect(reason) {},
  async sendMessage({ chatId, text, type, replyToId }) {
    return { id: "msg_1", sender: "bot", timestamp: Date.now() };
  },
  async getUser(userId) {
    return { id: userId, username: "usuario" };
  }
};

const client = new TokLeys({ transport });

client.messages.handleIncomingMessage({
  id: "msg_2",
  sender: "user_1",
  chat: "chat_1",
  body: "!ping",
  type: "text",
  timestamp: Date.now()
});
```

---

## Licencia

MIT
