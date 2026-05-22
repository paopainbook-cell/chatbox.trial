// env-loader DEBE ser el primer import — carga .env.local antes de
// que cualquier otro módulo lea process.env
import "./env-loader";

import fs from "node:fs";
import path from "node:path";
import { start } from "../src/lib/baileys/client";

const RESTART_FLAG = path.resolve(process.cwd(), "data/.restart");
const AUTH_DIR = path.resolve(process.cwd(), "auth");

console.log("[bot] iniciando agente WhatsApp...");

async function run() {
  let handle = await start();

  // poll para detectar señal de desconexión manual desde el dashboard
  setInterval(async () => {
    if (!fs.existsSync(RESTART_FLAG)) return;

    console.log("[bot] flag .restart detectado — reiniciando sesión");
    try {
      fs.unlinkSync(RESTART_FLAG);
    } catch {}

    try {
      await handle.shutdown();
    } catch {}

    try {
      fs.rmSync(AUTH_DIR, { recursive: true, force: true });
    } catch {}

    // pequeña pausa para que el socket se cierre limpio
    await new Promise((r) => setTimeout(r, 1000));

    console.log("[bot] arrancando sesión nueva...");
    handle = await start();
  }, 1000);
}

run().catch((err) => {
  console.error("[bot] error fatal:", err);
  process.exit(1);
});
