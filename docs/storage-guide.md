# Guia de Almacenamiento en TokLeys

TokLeys permite elegir el backend de almacenamiento segun el tipo de bot o entorno de ejecucion.

## Opciones disponibles

- **`MemoryStorage`**: Guarda datos solo en memoria RAM. Ideal para pruebas unitarias, prototipos rapidos o bots sin estado persistente entre reinicios.
- **`FileStorage`**: Guarda los datos en un archivo JSON en disco. Es sencillo, legible y no requiere dependencias externas, pero en escrituras muy frecuentes o procesos abruptos conviene vigilar el disco.
- **`SqliteStorage`**: Guarda sesiones en una tabla SQLite (`session_key`, `payload`, `updated_at`) usando `ON CONFLICT(session_key) DO UPDATE`. Acepta cualquier instancia de base de datos que exponga `exec()` y `prepare()`, como `DatabaseSync` de `node:sqlite`.

## Migracion de JSON a SQLite

Puedes migrar una sesion existente desde `FileStorage` hacia `SqliteStorage` con el script incluido:

```bash
node scripts/migrate-file-to-sqlite.mjs ./sessions/default.json ./sessions/tokleys.sqlite default
```
