import type { GuestRecord } from "../types";

interface GuestRowProps {
  guest: GuestRecord;
  pending: boolean;
  showTable?: boolean;
  onToggle: (id: number, checkedIn: boolean) => void;
}

export function GuestRow({ guest, pending, showTable = true, onToggle }: GuestRowProps) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate text-lg font-semibold text-slate-900">{guest.guest_name}</p>
          {guest.needs_review && (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
              Needs review
            </span>
          )}
          {pending && (
            <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-700">
              Pending sync
            </span>
          )}
        </div>
        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-sm text-slate-500">
          {showTable && (
            <span>
              {guest.table_label}
              {guest.table_tag ? ` · ${guest.table_tag}` : ""} · Seat {guest.seat_number}
            </span>
          )}
          {!showTable && <span>Seat {guest.seat_number}</span>}
          {guest.phone && <span>{guest.phone}</span>}
        </div>
        {guest.checked_in && guest.checked_in_by && (
          <p className="mt-1 text-xs text-slate-400">
            Checked in by {guest.checked_in_by}
            {guest.checked_in_at ? ` · ${formatTime(guest.checked_in_at)}` : ""}
          </p>
        )}
        {guest.needs_review && guest.review_note && (
          <p className="mt-1 text-xs italic text-amber-700">{guest.review_note}</p>
        )}
      </div>

      <div className="flex flex-shrink-0 flex-col items-end gap-1">
        <button
          type="button"
          onClick={() => onToggle(guest.id, true)}
          className={
            guest.checked_in
              ? "rounded-lg bg-emerald-100 px-4 py-2.5 text-sm font-semibold text-emerald-800 ring-1 ring-emerald-300"
              : "rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white active:bg-slate-700"
          }
        >
          {guest.checked_in ? "✓ Checked in" : "Check in"}
        </button>
        {guest.checked_in && (
          <button
            type="button"
            onClick={() => onToggle(guest.id, false)}
            className="text-xs font-medium text-slate-400 underline underline-offset-2"
          >
            Undo
          </button>
        )}
      </div>
    </div>
  );
}

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  } catch {
    return "";
  }
}
