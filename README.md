# Agente WhatsApp Local

Dashboard local para gestionar conversaciones de WhatsApp con respuestas automáticas por IA.

## Inicio rápido

### 1. Variables de entorno

```bash
cp .env.example .env.local
```

Edita `.env.local`:

```
OPENROUTER_API_KEY=sk-or-tu-clave
OPENROUTER_MODEL=openai/gpt-4o-mini
```

> **Nota sobre modelos**: Los modelos `:free` de OpenRouter tienen límite de ~50 requests/día sin créditos cargados. Para uso real se recomienda `openai/gpt-4o-mini` (~$0.15 por millón de tokens, centavos por mes).

### 2. Instalar dependencias

```bash
npm install
```

### 3. Levantar en desarrollo

En dos terminales separadas:

```bash
# Terminal 1 — proceso bot (Baileys)
npm run start:bot

# Terminal 2 — dashboard Next.js
npm run dev
```

O ambos juntos (producción):

```bash
npm run start:all
```

### 4. Conectar WhatsApp

Abre [http://localhost:3000](http://localhost:3000) y escanea el QR con tu teléfono:

1. WhatsApp → Configuración → Dispositivos vinculados
2. "Vincular un dispositivo"
3. Escanea el QR

La sesión se guarda en `./auth/`. Los reinicios posteriores del bot no necesitan nuevo QR mientras la sesión siga activa en WhatsApp.

## Personalizar el prompt del bot

Edita `src/lib/system-prompt.ts`:

```typescript
export const SYSTEM_PROMPT = `
Eres el asistente de [Tu Negocio]. Responde en español neutro...
`.trim();
```

## Estructura del proyecto

```
src/
  app/                  Next.js App Router
    api/
      connection/       status y disconnect
      conversations/    lista y DELETE
      messages/         GET y POST por conversación
      mode/             toggle AI/HUMAN
  components/           UI React
  lib/
    db.ts               SQLite + helpers
    openrouter.ts       cliente LLM
    system-prompt.ts    prompt personalizable
    baileys/
      client.ts         gestión de conexión WA
      handler.ts        procesamiento de mensajes
scripts/
  env-loader.ts         carga .env.local (side-effect)
  start-bot.ts          entrypoint del proceso bot
data/                   base de datos SQLite (gitignored)
auth/                   sesión Baileys (gitignored)
```

## Deploy en producción (EasyPanel / Railway)

### Requisitos críticos

1. **Volúmenes persistentes** obligatorios:
   - `/app/data` — base de datos SQLite
   - `/app/auth` — sesión de WhatsApp

   Sin ellos cada redespliegue pierde conversaciones y obliga a re-escanear el QR.

2. Variables de entorno en el panel del servidor:
   - `OPENROUTER_API_KEY`
   - `OPENROUTER_MODEL`

El `nixpacks.toml` y el `Procfile` ya están configurados para EasyPanel/Railway con Node 22.

## ⚠️ Seguridad — IMPORTANTE

**El dashboard NO tiene autenticación.** Cualquier persona con acceso a la URL puede leer todas las conversaciones y enviar mensajes haciéndose pasar por el dueño.

**Antes de exponer a internet:**
- Activa basic auth a nivel proxy (EasyPanel / Caddy / Nginx)
- O usa Cloudflare Access

**No expongas el dashboard sin protección. Es bloqueante para producción.**

## Modos de respuesta

- **Modo IA**: el bot responde automáticamente usando el LLM configurado
- **Modo Humano**: el bot guarda los mensajes pero no responde. Puedes responder manualmente desde el dashboard

El toggle está arriba de cada panel de conversación.

## Resolución de problemas

| Síntoma | Causa probable | Solución |
|---------|---------------|----------|
| QR no aparece | Proceso bot no está corriendo | Ejecuta `npm run start:bot` |
| Error 440 en loop | Sesión en conflicto | En tu teléfono: Configuración → Dispositivos vinculados → borra dispositivos viejos |
| Error 429 en LLM | Cuota `:free` agotada | Cambia a `openai/gpt-4o-mini` en `.env.local` |
| QR expirado | Pasaron +60s sin escanear | Reinicia el bot, se genera uno nuevo |

## Mejoras pendientes (v2)

- Soporte de imágenes salientes (enviar PNG de productos)
- Function calling con `tools` de OpenRouter
- Auto-toggle a HUMAN cuando el bot detecta frase específica (regex en `handler.ts`)
- WebSocket en lugar de polling para respuesta en tiempo real
- Autenticación básica integrada en Next.js (middleware)
- Soporte de grupos (actualmente filtrados)
- Estadísticas de uso del LLM
