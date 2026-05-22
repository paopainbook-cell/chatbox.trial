interface Props {
  role: "user" | "assistant" | "human";
  content: string;
  createdAt: number;
}

function formatTime(unixSec: number): string {
  return new Date(unixSec * 1000).toLocaleTimeString("es", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function MessageBubble({ role, content, createdAt }: Props) {
  const isLeft = role === "user";

  const bubbleClass = isLeft
    ? "bg-white border border-gray-200 text-gray-800 self-start"
    : role === "human"
    ? "bg-amber-100 text-amber-900 self-end"
    : "bg-emerald-500 text-white self-end";

  const label = role === "assistant" ? "IA" : role === "human" ? "Tú" : null;

  return (
    <div className={`flex flex-col max-w-[75%] ${isLeft ? "items-start" : "items-end"}`}>
      {label && (
        <span className="text-[10px] text-gray-400 mb-0.5 px-1">{label}</span>
      )}
      <div className={`rounded-2xl px-4 py-2 text-sm leading-relaxed ${bubbleClass}`}>
        {content}
      </div>
      <span className="text-[10px] text-gray-400 mt-0.5 px-1">
        {formatTime(createdAt)}
      </span>
    </div>
  );
}
