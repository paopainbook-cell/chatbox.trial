import OpenAI from "openai";
import { SYSTEM_PROMPT } from "./system-prompt";
import type { Message } from "./db";

const client = new OpenAI({
  apiKey: process.env.OPENROUTER_API_KEY ?? "",
  baseURL: "https://openrouter.ai/api/v1",
  defaultHeaders: {
    "HTTP-Referer": "http://localhost:3000",
    "X-Title": "Agente WhatsApp Local",
  },
});

const MODEL = process.env.OPENROUTER_MODEL ?? "openai/gpt-4o-mini";

export async function generateReply(history: Message[]): Promise<string> {
  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    { role: "system", content: SYSTEM_PROMPT },
    ...history.map((m) => ({
      // mensajes 'human' del dashboard = respuestas previas del bot
      role: (m.role === "user" ? "user" : "assistant") as "user" | "assistant",
      content: m.content,
    })),
  ];

  const start = Date.now();
  const response = await client.chat.completions.create({
    model: MODEL,
    messages,
    max_tokens: 300,
  });

  const elapsed = Date.now() - start;
  console.log(`[openrouter] respuesta en ${elapsed}ms, modelo=${MODEL}`);

  return response.choices[0]?.message?.content?.trim() ?? "";
}
