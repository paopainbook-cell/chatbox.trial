import type { WASocket, proto } from "@whiskeysockets/baileys";
import {
  getOrCreateConversation,
  getConversationById,
  insertMessage,
  getRecentHistory,
} from "../db";
import { generateReply } from "../openrouter";

export async function handleIncomingMessage(
  sock: WASocket,
  msg: proto.IWebMessageInfo
): Promise<void> {
  // ignorar mensajes propios
  if (msg.key.fromMe) return;

  const remoteJid = msg.key.remoteJid ?? "";

  // ignorar grupos
  if (remoteJid.endsWith("@g.us")) return;

  // solo chats 1:1
  if (!remoteJid.endsWith("@s.whatsapp.net")) return;

  const text =
    msg.message?.conversation ??
    msg.message?.extendedTextMessage?.text ??
    null;

  // ignorar audio, imagen, sticker, etc.
  if (!text) return;

  const phone = remoteJid.replace("@s.whatsapp.net", "");
  const pushName = msg.pushName ?? null;

  console.log(`[bot] ← Mensaje de ${phone} (${pushName ?? "sin nombre"}): "${text}"`);

  const convo = getOrCreateConversation(phone, pushName);
  insertMessage(convo.id, "user", text);

  // re-leer para obtener el modo más reciente (pudo haber cambiado)
  const fresh = getConversationById(convo.id);
  if (!fresh || fresh.mode !== "AI") {
    console.log(`[bot] chat ${phone} en modo HUMAN — no respondo`);
    return;
  }

  const history = getRecentHistory(convo.id, 20);
  console.log(`[bot] llamando LLM con ${history.length} mensajes...`);

  let reply: string;
  try {
    const start = Date.now();
    reply = await generateReply(history);
    console.log(`[bot] LLM respondió en ${Date.now() - start}ms`);
  } catch (err) {
    console.error("[bot] error al llamar LLM:", err);
    return;
  }

  if (!reply) return;

  insertMessage(convo.id, "assistant", reply);
  await sock.sendMessage(remoteJid, { text: reply });
  console.log(`[bot] → Enviado a ${phone}: "${reply}"`);
}
