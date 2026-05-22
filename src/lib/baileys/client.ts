import path from "node:path";
import fs from "node:fs";
import pino from "pino";
import {
  makeWASocket,
  useMultiFileAuthState,
  fetchLatestBaileysVersion,
  DisconnectReason,
  Browsers,
} from "@whiskeysockets/baileys";
import type { WASocket } from "@whiskeysockets/baileys";
import qrcodeTerminal from "qrcode-terminal";
import { setConnectionState, getConnectionState } from "../db";
import { handleIncomingMessage } from "./handler";
import { getPendingOutbox, markOutboxSent } from "../db";

const AUTH_DIR = path.resolve(process.cwd(), "auth");
const logger = pino({ level: "silent" });

export interface BotHandle {
  sock: WASocket;
  shutdown: () => Promise<void>;
}

let handle: BotHandle | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
let outboxTimer: ReturnType<typeof setInterval> | null = null;

function stopOutboxPoller() {
  if (outboxTimer) {
    clearInterval(outboxTimer);
    outboxTimer = null;
  }
}

function startOutboxPoller(sock: WASocket) {
  stopOutboxPoller();
  outboxTimer = setInterval(async () => {
    const pending = getPendingOutbox(20);
    for (const item of pending) {
      try {
        const jid = item.phone.includes("@")
          ? item.phone
          : `${item.phone}@s.whatsapp.net`;
        await sock.sendMessage(jid, { text: item.content });
        markOutboxSent(item.id);
        console.log(`[bot] outbox enviado → ${item.phone}: "${item.content}"`);
      } catch (err) {
        console.warn(`[bot] outbox falló para id=${item.id}:`, err);
      }
    }
  }, 2000);
}

export async function start(): Promise<BotHandle> {
  fs.mkdirSync(AUTH_DIR, { recursive: true });

  let version: [number, number, number] | undefined;
  try {
    const fetched = await fetchLatestBaileysVersion();
    version = fetched.version;
    console.log(`[bot] versión Baileys: ${version.join(".")}`);
  } catch (err) {
    console.warn("[bot] no se pudo obtener última versión WA:", err);
  }

  const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);

  const sock = makeWASocket({
    version,
    auth: state,
    logger,
    browser: Browsers.macOS("Desktop"),
    markOnlineOnConnect: false,
    syncFullHistory: false,
  });

  handle = {
    sock,
    shutdown: async () => {
      stopOutboxPoller();
      try {
        await sock.logout();
      } catch {}
      try {
        sock.end(undefined);
      } catch {}
    },
  };

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", async (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      console.log("[bot] QR recibido — escanear desde localhost:3000");
      qrcodeTerminal.generate(qr, { small: true });
      setConnectionState({ status: "qr", qr_string: qr, phone: null });
    }

    if (connection === "connecting") {
      const current = getConnectionState();
      if (current.status === "disconnected") {
        setConnectionState({ status: "connecting" });
      }
    }

    if (connection === "open") {
      stopOutboxPoller();
      const rawId = sock.user?.id ?? "";
      // formato: 5491155...:N@s.whatsapp.net → tomar antes del ":"
      const phone = rawId.split(":")[0].split("@")[0];
      console.log(`[bot] conectado como ${phone}`);
      setConnectionState({ status: "connected", qr_string: null, phone });
      startOutboxPoller(sock);
    }

    if (connection === "close") {
      stopOutboxPoller();
      const code = (lastDisconnect?.error as { output?: { statusCode?: number } })
        ?.output?.statusCode;
      console.log(`[bot] conexión cerrada, code=${code}`);

      if (code === DisconnectReason.loggedOut) {
        console.log("[bot] sesión cerrada (loggedOut) — no reconectando");
        setConnectionState({
          status: "disconnected",
          qr_string: null,
          phone: null,
        });
        return;
      }

      scheduleReconnect(code);
    }
  });

  sock.ev.on("messages.upsert", async ({ messages, type }) => {
    if (type !== "notify") return;
    for (const msg of messages) {
      await handleIncomingMessage(sock, msg);
    }
  });

  return handle;
}

function scheduleReconnect(code: number | undefined) {
  if (reconnectTimer) return;
  // code 440 = connectionReplaced, necesita más espera para no entrar en loop
  const delay = code === 440 ? 15000 : 5000;
  console.log(`[bot] reconectando en ${delay / 1000}s...`);
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    if (handle) {
      try {
        handle.sock.end(undefined);
      } catch {}
      handle = null;
    }
    start().catch((err) => console.error("[bot] error al reconectar:", err));
  }, delay);
}
