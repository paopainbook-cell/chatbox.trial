"use client";

import { useState, useEffect, useCallback } from "react";
import QRScreen from "./QRScreen";
import DashboardHeader from "./DashboardHeader";
import ConversationList from "./ConversationList";
import ConversationPanel from "./ConversationPanel";

interface StatusResponse {
  status: "disconnected" | "qr" | "connecting" | "connected";
  qrPng?: string;
  phone?: string;
  updatedAt: number;
}

interface Conversation {
  id: number;
  phone: string;
  name: string | null;
  mode: "AI" | "HUMAN";
  last_message_at: number | null;
  last_message_preview: string | null;
}

export default function ConnectionGate() {
  const [connStatus, setConnStatus] =
    useState<StatusResponse["status"]>("disconnected");
  const [qrPng, setQrPng] = useState<string | null>(null);
  const [phone, setPhone] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<number>(0);

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const pollStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/connection/status");
      if (!res.ok) return;
      const data: StatusResponse = await res.json();
      setConnStatus(data.status);
      setQrPng(data.qrPng ?? null);
      setPhone(data.phone ?? null);
      setUpdatedAt(data.updatedAt);
    } catch {}
  }, []);

  const pollConversations = useCallback(async () => {
    if (connStatus !== "connected") return;
    try {
      const res = await fetch("/api/conversations");
      if (!res.ok) return;
      const data: Conversation[] = await res.json();
      setConversations(data);
    } catch {}
  }, [connStatus]);

  // polling de estado de conexión
  useEffect(() => {
    pollStatus();
    const t = setInterval(pollStatus, 2000);
    return () => clearInterval(t);
  }, [pollStatus]);

  // polling de lista de conversaciones
  useEffect(() => {
    pollConversations();
    const t = setInterval(pollConversations, 2000);
    return () => clearInterval(t);
  }, [pollConversations]);

  function handleDisconnect() {
    setConnStatus("disconnected");
    setQrPng(null);
    setPhone(null);
    setConversations([]);
    setSelectedId(null);
  }

  function handleModeChange(id: number, mode: "AI" | "HUMAN") {
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, mode } : c))
    );
  }

  function handleDelete() {
    setConversations((prev) =>
      prev.filter((c) => c.id !== selectedId)
    );
    setSelectedId(null);
  }

  if (connStatus !== "connected") {
    return (
      <QRScreen
        status={connStatus as "disconnected" | "qr" | "connecting"}
        qrPng={qrPng}
        updatedAt={updatedAt}
      />
    );
  }

  const selected = conversations.find((c) => c.id === selectedId) ?? null;

  return (
    <div className="flex flex-col h-screen">
      <DashboardHeader phone={phone ?? ""} onDisconnect={handleDisconnect} />
      <div className="flex flex-1 overflow-hidden">
        {/* lista de conversaciones */}
        <aside className="w-72 shrink-0 border-r border-gray-200 bg-white flex flex-col">
          <div className="px-4 py-3 border-b border-gray-100">
            <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Conversaciones
            </h2>
          </div>
          <ConversationList
            conversations={conversations}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
        </aside>

        {/* panel derecho */}
        <main className="flex-1 flex flex-col overflow-hidden bg-gray-50">
          {selected ? (
            <ConversationPanel
              key={selected.id}
              conversation={selected}
              onModeChange={(mode) => handleModeChange(selected.id, mode)}
              onDelete={handleDelete}
            />
          ) : (
            <div className="flex items-center justify-center flex-1 text-gray-400 text-sm">
              Selecciona una conversación
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
