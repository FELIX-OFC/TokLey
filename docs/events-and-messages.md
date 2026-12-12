# Eventos y Mensajes en TokLeys

TokLeys centraliza los eventos del cliente a traves de `EventBus` y normaliza los mensajes mediante la clase `Message`.

## Eventos del cliente

- `ready`: Se emite cuando el estado de conexion pasa a `"connected"`.
- `disconnected`: Se emite cuando el estado pasa a `"disconnected"`.
- `connection_state`: Se emite en cada cambio de estado (`"disconnected"`, `"connecting"`, `"connected"`, `"reconnecting"`).
- `message` y `message_received`: Se emiten cuando entra un mensaje nuevo y pasa el filtro de deduplicacion por ID.
- `error`: Se emite cuando ocurre un error controlado en operaciones del cliente.

## Objeto `Message` y `message.reply()`

Cada mensaje recibido o enviado es una instancia de `Message`:

```javascript
client.on("message", async (message) => {
  console.log({
    id: message.id,
    sender: message.sender,
    chat: message.chat,
    body: message.body,
    type: message.type,
    timestamp: message.timestamp
  });

  if (message.body === "!hola") {
    await message.reply("Hola, que tal?");
  }
});
```

## Historial y conversaciones
- client.getConversations(): Retorna el listado de conversaciones registradas en ConversationStore.

- client.getHistory(chatId, limit): Retorna los mensajes guardados de un chat especifico.
