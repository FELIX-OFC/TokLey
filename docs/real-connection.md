# Conexion Real con Cuenta de TikTok

TokLeys distingue entre conexiones simuladas y conexiones reales mediante `client.getConnectionMode()`.

## Modos de conexion

- `"simulated"`: Sin transporte o usando adaptadores locales de prueba como `MockTransport` y `MemoryBusTransport`.
- `"webhook"`: Usando `WebhookTransport` hacia un endpoint externo.
- `"real"`: Usando un transporte con `isReal = true` o `mode = "real"`, como `TikTokAccountTransport`.

## Autenticacion con cuenta

Antes de conectar en modo real, guarda las credenciales o metadatos de sesion de la cuenta:

```javascript
await client.auth.setCredentials({
  accessToken: "tu_token_si_aplica",
  metadata: {
    cookie: "tu_cookie_de_sesion",
    sessionId: "id_de_sesion",
    userAgent: "tu_user_agent"
  }
});
```

Si faltan credenciales o metadatos de sesion, connect() lanzara un error de autenticacion (AuthError).
