import type { ConnectionStatus } from "../types";

const CONFIG: Record<ConnectionStatus, { label: string; dot: string; text: string; bg: string }> = {
  connected: { label: "Connected", dot: "bg-emerald-500", text: "text-emerald-700", bg: "bg-emerald-50" },
  connecting: { label: "Connecting…", dot: "bg-sky-500 animate-pulse", text: "text-sky-700", bg: "bg-sky-50" },
  reconnecting: { label: "Reconnecting…", dot: "bg-amber-500 animate-pulse", text: "text-amber-700", bg: "bg-amber-50" },
  offline: { label: "Offline", dot: "bg-rose-500", text: "text-rose-700", bg: "bg-rose-50" },
};

export function StatusIndicator({
  status,
  pendingCount,
}: {
  status: ConnectionStatus;
  pendingCount: number;
}) {
  const config = CONFIG[status];
  return (
    <div className="flex items-center gap-2">
      <span className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${config.bg} ${config.text}`}>
        <span className={`h-2 w-2 rounded-full ${config.dot}`} />
        {config.label}
      </span>
      {pendingCount > 0 && (
        <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-sky-700">
          {pendingCount} pending sync
        </span>
      )}
    </div>
  );
}
