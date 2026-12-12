# Transportes y Funciones Experimentales

TokLeys mantiene separado el nucleo de automatizacion del transporte de red especifico de TikTok.

## Como funciona `transport`

Un objeto `transport` puede implementar los metodos que necesite:
- `connect(client)`
- `disconnect(reason)`
- `sendMessage({ chatId, text, type, replyToId })`
- `sendImage({ chatId, buffer, mimeType, size, caption })`
- `sendVideo({ chatId, buffer, mimeType, size, caption })`
- `getUser(userId)`

Cuando llega un mensaje desde una fuente externa, el transporte invoca `client.messages.handleIncomingMessage(rawMessage)` para normalizarlo y emitir los eventos `message` y `message_received`.

## Alcance experimental

- **Mensajeria directa:** Las rutas o adaptadores no oficiales dependen de estructuras internas de TikTok que pueden cambiar o aplicar restricciones, mientras que las integraciones oficiales requieren aprobacion y permisos correspondientes.
