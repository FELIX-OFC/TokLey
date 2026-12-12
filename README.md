# TokLeys

Librería modular para **Node.js (`>= 18.0.0`)** inspirada en **Baileys** para crear bots, automatizaciones e integraciones orientadas a **TikTok**, diseñada para operar sin depender de Python ni exigir Chromium, Puppeteer o Playwright en el núcleo.

Compatible de forma nativa con **ESM (`import`)** y **CommonJS (`require`)**.

- **Autor / Creador:** [Dev-FelixOfc](https://github.com/Dev-FelixOfc)
- **Licencia:** MIT
- **Entorno:** Node.js `>= 18.0.0`

## ¿Qué es TokLeys y cuál es su visión?

La mayoría de soluciones para automatizar TikTok dependen de navegadores pesados abiertos en segundo plano o scripts aislados difíciles de mantener. **TokLeys** nace para ofrecer a los desarrolladores una **librería limpia, extensible y orientada a eventos** donde solo tengas que instanciar un cliente, escuchar eventos (`message`, `ready`, `disconnected`, `error`) y responder usando métodos intuitivos como `message.reply()` o `client.sendMessage()`.

### Transparencia técnica: Estable vs. Experimental

TokLeys separa claramente su núcleo estable de las capas que dependen de permisos o protocolos externos de TikTok:

| Módulo / Capacidad | Estado | Descripción técnica |
| :--- | :--- | :--- |
| **Núcleo (`TokLeys`, `EventBus`, `ConnectionManager`)** | **Estable** | Máquina de estados, reconexión exponencial controlada, deduplicación de eventos y cola con *rate limiting*. |
| **Autenticación y Sesiones (`AuthManager`, `SessionManager`, `FileStorage`, `SqliteStorage`, `MemoryStorage`)** | **Estable** | Persistencia de tokens/metadatos en memoria, archivo JSON o SQLite, control de expiración y renovación automática. |
| **Mensajería normalizada (`Message`, `MessageService`, `ConversationStore`)** | **Estable** | Estructura unificada de mensajes entrantes/salientes, historial por chat y `message.reply()`. |
| **Multimedia (`FileHelper`, `ImageHandler`, `VideoHandler`)** | **Estable** | Lectura de archivos o `Buffer`, detección de MIME types y validación de tamaños máximos. |
| **Transporte de DM en TikTok (`transport`)** | **Experimental / Requiere autorización** | TikTok no ofrece una API pública abierta para cuentas personales arbitrarias. La *Business Messaging API* oficial requiere aprobación empresarial; las rutas web privadas son experimentales y se conectan inyectando un adaptador `transport` (`TikTokAccountTransport`, `WebhookTransport`, `MockTransport`, `MemoryBusTransport`). |
| **Descarga de videos (`VideoDownloader`)** | **Experimental / Modular** | Módulo independiente separado del núcleo; requiere inyectar un `provider` compatible. |
| **Grupos y Stickers** | **Planificado** | Previstos para versiones futuras sin bloquear la mensajería privada. |

## Arquitectura del Proyecto

```text
tokleys/
├── src/
│   ├── index.mjs                  # Exportaciones públicas para ESM (import)
│   ├── index.cjs                  # Punto de entrada para CommonJS (require)
│   ├── core/
│   │   ├── client.js              # Clase principal TokLeys (orquestador)
│   │   ├── connection.js          # Máquina de estados y reconexión controlada
│   │   ├── events.js              # EventBus con ventana de deduplicación
│   │   └── errors.js              # Clases de error tipadas
│   ├── auth/
│   │   ├── auth.js                # Gestión de credenciales, expiración y refresh
│   │   ├── session.js             # Serialización y ciclo de vida de sesión
│   │   ├── storage.js             # MemoryStorage y FileStorage (JSON)
│   │   └── storage-sqlite.js      # SqliteStorage
│   ├── messages/
│   │   ├── message.js             # Modelo Message con .reply() y .toJSON()
│   │   ├── messages.js            # MessageService (envío, respuesta y recepción)
│   │   └── conversations.js       # Almacén en memoria de chats e historiales
│   ├── media/
│   │   ├── files.js               # Resolución de Buffer/rutas y MIME types
│   │   ├── images.js              # Validación y envío de imágenes
│   │   └── videos.js              # Validación y envío de videos
│   ├── users/
│   │   └── users.js               # Normalización y caché TTL de perfiles de usuario
│   ├── realtime/
│   │   ├── websocket.js           # Cliente WebSocket desacoplado
│   │   └── synchronization.js     # SyncQueue para concurrencia y rate limiting
│   └── downloader/
│       └── downloader.js          # VideoDownloader independiente
├── adapters/
│   ├── mock-transport.js          # Transporte simulado para pruebas
│   ├── memory-bus-transport.js    # Transporte con cola en memoria
│   ├── webhook-transport.js       # Transporte hacia endpoint HTTP
│   └── tiktok-account-transport.js# Transporte orientado a cuenta/sesión de TikTok
├── examples/
│   ├── basic.mjs                  # Ejemplo mínimo de bot con TokLeys
│   ├── sqlite-session.mjs         # Ejemplo con SqliteStorage
│   ├── custom-transport.mjs       # Ejemplo con MockTransport
│   ├── multi-session.mjs          # Ejemplo con múltiples sesiones
│   ├── media-and-downloader.mjs   # Ejemplo de multimedia y descarga
│   └── webhook-bot.mjs            # Ejemplo con WebhookTransport
├── scripts/
│   ├── migrate-file-to-sqlite.mjs # Migración de sesión JSON a SQLite
│   ├── check-session.mjs          # Inspección rápida de sesión
│   └── clear-session.mjs          # Limpieza de sesión
├── docs/
│   ├── architecture.md            # Arquitectura interna
│   ├── storage-guide.md           # Guía de almacenamiento y migración
│   ├── transports-and-experimental.md
│   ├── events-and-messages.md
│   ├── real-connection.md
│   ├── testing-guide.md
│   └── ai-bot-guide.md
├── tests/
│   ├── storage.test.mjs
│   ├── client-mode.test.mjs
│   ├── auth.test.mjs
│   ├── messages.test.mjs
│   └── tiktok-transport.test.mjs
├── package.json
└── README.md
```

## Instalación

```bash
npm install tokleys
```

## Inicio de Sesión y Gestión de Credenciales

TokLeys **no crea cuentas nuevas automáticamente**; se conecta a una cuenta de TikTok existente utilizando las credenciales o datos de sesión que configures antes o durante `client.connect()`.

### 1. Guardar y persistir una sesión en disco (`FileStorage` o `SqliteStorage`)

Cuando guardas credenciales con `client.auth.setCredentials(...)`, TokLeys las serializa en el almacenamiento elegido (`MemoryStorage`, `FileStorage` o `SqliteStorage`) para que en futuros reinicios la sesión se cargue automáticamente sin volver a autenticarte desde cero.

```javascript
import { TokLeys, FileStorage } from "tokleys";

const client = new TokLeys({
  storage: new FileStorage("./sessions/bot-session.json"),
  sessionId: "cuenta_principal",
  refreshHandler: async (currentCredentials) => {
    return {
      accessToken: "nuevo_access_token",
      refreshToken: currentCredentials.refreshToken,
      tokenType: "Bearer",
      expiresAt: Date.now() + 3600 * 1000,
      metadata: currentCredentials.metadata
    };
  }
});

await client.auth.setCredentials({
  accessToken: "tu_access_token",
  refreshToken: "tu_refresh_token",
  tokenType: "Bearer",
  expiresAt: Date.now() + 3600 * 1000,
  metadata: {
    sessionIdCookie: "valor_de_sesion"
  }
});
```

### 2. Obtener credenciales válidas o cerrar sesión

```javascript
const creds = await client.auth.getValidCredentials();

await client.auth.logout();
```

## Ejemplos de Uso Rápido

### En proyectos ESM (`import`)

```javascript
import { TokLeys, FileStorage } from "tokleys";

const client = new TokLeys({
  storage: new FileStorage("./sessions/default.json"),
  sessionId: "default"
});

client.on("ready", () => {
  console.log("TokLeys conectado y listo");
});

client.on("message", async (message) => {
  console.log(`[${message.chat}] ${message.sender}: ${message.body}`);

  if (message.body === "!ping") {
    await message.reply("Pong! 🏓");
  }

  if (message.body === "!info") {
    await client.sendMessage(message.chat, {
      text: "Bot impulsado por TokLeys"
    });
  }
});

client.on("disconnected", ({ meta }) => {
  console.log("Desconectado:", meta);
});

client.on("error", (error) => {
  console.error(`[${error.code}]`, error.message);
});

await client.connect();
```

### En proyectos CommonJS (`require`)

```javascript
const { loadTokLeys } = require("tokleys");

async function startBot() {
  const { TokLeys, FileStorage } = await loadTokLeys();

  const client = new TokLeys({
    storage: new FileStorage("./sessions/default.json"),
    sessionId: "default"
  });

  client.on("message", async (message) => {
    if (message.body === "!ping") {
      await message.reply("Pong! 🏓");
    }
  });

  await client.connect();
}

startBot();
```

## Guía Completa de la API (Referencia para Desarrolladores e IA)

### 1. Constructor `new TokLeys(options)`

| Opción | Tipo | Por defecto | Descripción |
| :--- | :--- | :--- | :--- |
| `transport` | `Object \| null` | `null` | Adaptador que implementa la comunicación con TikTok o entorno de pruebas. |
| `storage` | `MemoryStorage \| FileStorage \| SqliteStorage` | `new MemoryStorage()` | Backend de almacenamiento para persistir sesiones. |
| `sessionId` | `string` | `"default"` | Clave única de sesión (permite múltiples cuentas en un mismo storage). |
| `refreshHandler` | `Function \| null` | `null` | Callback `async (creds) => newCreds` invocado al expirar `expiresAt`. |
| `maxReconnectAttempts` | `number` | `5` | Límite máximo de intentos de reconexión automática. |
| `baseReconnectDelayMs` | `number` | `1000` | Tiempo base en milisegundos para *backoff* exponencial. |
| `maxReconnectDelayMs` | `number` | `30000` | Tope máximo de espera entre reintentos de reconexión. |
| `queueConcurrency` | `number` | `1` | Número máximo de operaciones simultáneas en `SyncQueue`. |
| `queueMinIntervalMs` | `number` | `250` | Pausa mínima en ms entre operaciones para evitar *rate limits*. |

### 2. Métodos del Cliente (`client`)

- `client.on(eventName, handler)`: Suscribe un listener permanente. Retorna `this`.
- `client.once(eventName, handler)`: Suscribe un listener de una sola ejecución. Retorna `this`.
- `client.off(eventName, handler)`: Elimina un listener registrado. Retorna `this`.
- `client.getConnectionMode()`: Devuelve `"real"`, `"webhook"` o `"simulated"` según el transporte activo.
- `await client.connect()`: Inicializa credenciales desde `storage` y conecta el transporte mediante la cola sincronizada.
- `await client.disconnect(reason = "manual")`: Desconecta de forma limpia y cancela reconexiones pendientes.
- `await client.sendMessage(chatId, content)`: Envía un mensaje a `chatId`. `content` puede ser un `string` o un objeto `{ text, type?, replyToId? }`. Retorna una instancia de `Message`.
- `await client.getUser(userId, options = { bypassCache: false })`: Consulta y normaliza un usuario (`{ id, username, displayName, avatarUrl, raw }`) usando caché TTL.
- `client.getConversations()`: Devuelve el arreglo de conversaciones almacenadas en memoria.
- `client.getHistory(chatId, limit = null)`: Devuelve los últimos `limit` mensajes (o todos) de un chat.

### 3. Eventos del Cliente

- **`ready`**: Emitido cuando `ConnectionManager` alcanza el estado `"connected"`. Payload: `{ state: "connected", meta }`.
- **`disconnected`**: Emitido cuando el cliente pasa a `"disconnected"`. Payload: `{ state: "disconnected", meta }`.
- **`connection_state`**: Emitido en cada transición (`"disconnected"`, `"connecting"`, `"connected"`, `"reconnecting"`). Payload: `{ state, meta }`.
- **`message`**: Emitido al recibir un mensaje nuevo (deduplicado por `message.id`). Payload: instancia de `Message`.
- **`message_received`**: Alias de `message` con el mismo payload (`Message`).
- **`error`**: Emitido cuando ocurre una excepción controlada en conexión, envío o consultas. Payload: instancia de `TokLeysError` (o subclase).

### 4. Objeto `Message`

Cada mensaje entrante o enviado expone:

- `message.id`: `string | null` — Identificador único del mensaje.
- `message.sender`: `string | null` — Identificador del remitente.
- `message.chat`: `string | null` — Identificador de la conversación.
- `message.body`: `string` — Contenido textual del mensaje.
- `message.type`: `string` — Tipo de mensaje (`"text"`, `"image"`, `"video"`, etc.).
- `message.timestamp`: `number` — Marca de tiempo Unix en milisegundos.
- `message.raw`: `Object` — Carga útil original recibida del transporte.
- `await message.reply(content)`: Responde directamente en `message.chat` adjuntando `replyToId: message.id`.
- `message.toJSON()`: Serializa el mensaje a un objeto plano.

### 5. Multimedia (`client.images` y `client.videos`)

- `await client.images.sendImage(chatId, input, { caption })`: Valida MIME (`image/jpeg`, `image/png`, `image/webp`, `image/gif`) y tamaño máximo (10 MB por defecto) desde una ruta de archivo, `Buffer` o `{ buffer, mimeType }`, y delega en `transport.sendImage(...)`.
- `await client.videos.sendVideo(chatId, input, { caption })`: Valida MIME (`video/mp4`, `video/quicktime`, `video/webm`) y tamaño máximo (50 MB por defecto) y delega en `transport.sendVideo(...)`.

### 6. Descarga de Videos (`VideoDownloader`)

Módulo independiente exportado desde la raíz:

```javascript
import { VideoDownloader } from "tokleys";

const downloader = new VideoDownloader({
  provider: {
    async download(url, options) {
      return { url, downloaded: true };
    }
  }
});

const result = await downloader.downloadVideo("https://www.tiktok.com/@usuario/video/123456789");
```

### 7. Cómo construir un Adaptador `transport`

Para conectar TokLeys con la API oficial de TikTok o con un conector experimental propio, pasa un objeto `transport` al constructor:

```javascript
const customTransport = {
  isReal: true,
  mode: "real",
  async connect(client) {
  },
  async disconnect(reason) {
  },
  async sendMessage({ chatId, text, type, replyToId }) {
    return {
      id: `msg_${Date.now()}`,
      sender: "bot_account",
      timestamp: Date.now()
    };
  },
  async sendImage({ chatId, buffer, mimeType, size, caption }) {
  },
  async sendVideo({ chatId, buffer, mimeType, size, caption }) {
  },
  async getUser(userId) {
    return {
      id: userId,
      username: "ejemplo",
      displayName: "Usuario Ejemplo",
      avatarUrl: null
    };
  }
};

const client = new TokLeys({ transport: customTransport });

client.messages.handleIncomingMessage({
  id: "msg_incoming_01",
  sender: "user_99",
  chat: "chat_99",
  body: "!ping",
  type: "text",
  timestamp: Date.now()
});
```

### 8. Clases de Error Disponibles

Todas heredan de `TokLeysError` e incluyen `.code` y `.details`:

- `TokLeysError` (`TOKLEYS_ERROR`)
- `AuthError` (`AUTH_ERROR`, `AUTH_MISSING_SESSION`, `AUTH_EXPIRED_NO_REFRESH`, `AUTH_REFRESH_FAILED`)
- `SessionError` (`SESSION_ERROR`, `SESSION_CORRUPTED`, `SESSION_READ_FAILED`, `SESSION_WRITE_FAILED`)
- `ConnectionError` (`CONNECTION_ERROR`, `CONNECTION_FAILED`, `DISCONNECT_FAILED`, `WS_NOT_CONNECTED`)
- `PermissionError` (`PERMISSION_ERROR`, `MESSAGING_TRANSPORT_UNAVAILABLE`, `DOWNLOADER_NO_PROVIDER`)
- `ValidationError` (`VALIDATION_ERROR`, `MEDIA_TOO_LARGE`, `IMAGE_UNSUPPORTED_TYPE`, `VIDEO_UNSUPPORTED_TYPE`)

## Preguntas Frecuentes (FAQ)

### ¿TokLeys crea una cuenta nueva de TikTok o se conecta a una cuenta existente?

**Se conecta a una cuenta existente.** TokLeys no registra cuentas nuevas ni automatiza creación de perfiles. Para operar, debes proporcionarle los tokens o datos de sesión de una cuenta que ya exista mediante `client.auth.setCredentials(...)`:

- **Con integración oficial (OAuth 2.0 / Business Messaging API):** usas el `accessToken` y `refreshToken` de tu cuenta/aplicación aprobada en TikTok for Developers.
- **Con sesión web (adaptador experimental):** usas las cookies o identificadores de sesión de una cuenta existente (se recomienda usar una cuenta secundaria dedicada exclusivamente al bot).
- **¿Se pueden usar ambos modos?** Sí. Al estar desacoplados `AuthManager` y `transport`, puedes usar distintas instancias de `TokLeys` con diferentes `sessionId` para cuentas oficiales o experimentales según el transporte que conectes.

### ¿Necesito instalar Python, Puppeteer o Playwright?

**No.** El núcleo de TokLeys está escrito al 100 % en JavaScript para Node.js (`>= 18`) sin dependencias externas pesadas ni navegadores headless obligatorios.

### ¿Funciona con `require()` y con `import`?

**Sí.** En proyectos ESM usas `import { TokLeys } from "tokleys"` y en proyectos CommonJS usas `const { loadTokLeys } = require("tokleys")`.

### ¿Puedo ejecutar varios bots al mismo tiempo?

**Sí.** Solo crea múltiples instancias de `new TokLeys({ sessionId: "bot_1", ... })` y `new TokLeys({ sessionId: "bot_2", ... })` apuntando a rutas o `sessionId` distintos.

## Créditos y Autoría

Desarrollado y diseñado por **[Dev-FelixOfc](https://github.com/Dev-FelixOfc)**.

Las contribuciones, reportes de errores y nuevos adaptadores de transporte son bienvenidos respetando la arquitectura modular y las políticas de uso responsable de la plataforma.
