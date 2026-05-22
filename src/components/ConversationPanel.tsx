"use client";

import { useState, useEffect, useRef } from "react";
import MessageBubble from "./MessageBubble";
import ModeToggle from "./ModeToggle";

interface Message {
  id: number;
  conversation_id: number;
  role: "user" | "assistant" | "human";
  content: string;
  created_at: number;
}

interface Conversation {
  id: number;
  phone: string;
  name: string | null;
  mode: "AI" | "HUMAN";
}

interface Props {
  conversation: Conversation;
  onModeChange: (mode: "AI" | "HUMAN") => void;
  onDelete: () => void;
}

export default function ConversationPanel({
  conversation,
  onModeChange,
  onDelete,
}: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [mode, setMode] = useState<"AI" | "HUMAN">(conversation.mode);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  // reset al cambiar de conversación
  useEffect(() => {
    setMessages([]);
    setMode(conversation.mode);
    setInput("");
    setShowConfirmDelete(false);
    fetchMessages();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversation.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function fetchMessages() {
    const res = await fetch(`/api/messages/${conversation.id}`);
    if (res.ok) {
      const data = await res.json();
      setMessages(data);
    }
  }

  // polling cada 2s
  useEffect(() => {
    const t = setInterval(fetchMessages, 2000);
    return () => clearInterval(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversation.id]);

  function handleModeChange(next: "AI" | "HUMAN") {
    setMode(next);
    onModeChange(next);
  }

  async function sendMessage() {
    const content = input.trim();
    if (!content || sending) return;
    setSending(true);
    setInput("");
    await fetch(`/api/messages/${conversation.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content }),
    });
    await fetchMessages();
    setSending(false);
  }

  async function confirmDelete() {
    await fetch(`/api/conversations/${conversation.id}`, { method: "DELETE" });
    onDelete();
  }

  return (
    <div className="flex flex-col h-full">
      {/* header del panel */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 bg-white shrink-0">
        <div>
          <p className="font-semibold text-sm">
            {conversation.name ?? conversation.phone}
          </p>
          <p className="text-xs text-gray-400">{conversation.phone}</p>
        </div>
        <div className="flex items-center gap-2">
          <ModeToggle
            conversationId={conversation.id}
            mode={mode}
            onChange={handleModeChange}
          />
          {!showConfirmDelete ? (
            <button
              onClick={() => setShowConfirmDelete(true)}
              className="text-xs text-red-400 hover:text-red-600 px-2 py-1 rounded hover:bg-red-50 transition-colors"
            >
              Borrar
            </button>
          ) : (
            <div className="flex items-center gap-1">
              <span className="text-xs text-gray-500">¿Confirmar?</span>
              <button
                onClick={confirmDelete}
                className="text-xs text-red-600 font-semibold px-2 py-1 hover:underline"
              >
                Sí
              </button>
              <button
                onClick={() => setShowConfirmDelete(false)}
                className="text-xs text-gray-500 px-2 py-1 hover:underline"
              >
                No
              </button>
            </div>
          )}
        </div>
      </div>

      {/* mensajes */}
      <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-3">
        {messages.length === 0 && (
          <p className="text-center text-gray-400 text-sm mt-8">
            Sin mensajes aún.
          </p>
        )}
        {messages.map((m) => (
          <MessageBubble
            key={m.id}
            role={m.role}
            content={m.content}
            createdAt={m.created_at}
          />
        ))}
        <div ref={bottomRef} />
      </div>

      {/* composer */}
      <div className="shrink-0 border-t border-gray-200 bg-white px-4 py-3">
        {mode === "AI" ? (
          <p className="text-xs text-gray-400 text-center py-1">
            El bot responde automáticamente en modo IA
          </p>
        ) : (
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendMessage()}
              placeholder="Escribe un mensaje..."
              className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
            <button
              onClick={sendMessage}
              disabled={sending || !input.trim()}
              className="bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
            >
              Enviar
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
