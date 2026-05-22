"use client";

interface Conversation {
  id: number;
  phone: string;
  name: string | null;
  mode: "AI" | "HUMAN";
  last_message_at: number | null;
  last_message_preview: string | null;
}

interface Props {
  conversations: Conversation[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}

function relativeTime(unixSec: number | null): string {
  if (!unixSec) return "";
  const diffMin = Math.floor((Date.now() / 1000 - unixSec) / 60);
  if (diffMin < 1) return "ahora";
  if (diffMin < 60) return `hace ${diffMin} min`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `hace ${diffH}h`;
  return `hace ${Math.floor(diffH / 24)}d`;
}

export default function ConversationList({
  conversations,
  selectedId,
  onSelect,
}: Props) {
  if (conversations.length === 0) {
    return (
      <div className="p-6 text-center text-gray-400 text-sm">
        Sin conversaciones aún. Espera el primer mensaje.
      </div>
    );
  }

  return (
    <ul className="overflow-y-auto h-full">
      {conversations.map((c) => (
        <li key={c.id}>
          <button
            onClick={() => onSelect(c.id)}
            className={`w-full text-left px-4 py-3 border-b border-gray-100 hover:bg-gray-50 transition-colors ${
              selectedId === c.id ? "bg-gray-100" : ""
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-sm truncate">
                {c.name ?? c.phone}
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <span
                  className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                    c.mode === "AI"
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-amber-100 text-amber-700"
                  }`}
                >
                  {c.mode}
                </span>
                <span className="text-[10px] text-gray-400">
                  {relativeTime(c.last_message_at)}
                </span>
              </div>
            </div>
            {c.last_message_preview && (
              <p className="text-xs text-gray-400 truncate mt-0.5">
                {c.last_message_preview}
              </p>
            )}
          </button>
        </li>
      ))}
    </ul>
  );
}
