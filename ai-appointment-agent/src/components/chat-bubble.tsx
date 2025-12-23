import { AgentMessage } from "@/lib/types";
import { cn } from "@/lib/utils";

type Props = {
  message: AgentMessage;
};

export function ChatBubble({ message }: Props) {
  const isAgent = message.role === "assistant";

  return (
    <div
      className={cn(
        "flex w-full flex-col gap-1",
        isAgent ? "items-start" : "items-end",
      )}
    >
      <span className="text-xs font-medium text-zinc-500">
        {isAgent ? "Agent" : "You"}
      </span>
      <div
        className={cn(
          "max-w-[90%] whitespace-pre-line rounded-2xl px-4 py-3 text-sm shadow-sm",
          isAgent
            ? "bg-white text-zinc-800 ring-1 ring-zinc-200"
            : "bg-blue-600 text-white",
        )}
      >
        {message.content}
      </div>
      <span className="text-[10px] uppercase tracking-wide text-zinc-400">
        {new Date(message.createdAt).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })}
      </span>
    </div>
  );
}

