import { useMemo } from "react";
import { useSocketContext } from "../context/SocketContext";
import { groupByTable } from "../lib/tableUtils";
import { Banner } from "../components/Banner";

function ProgressBar({ value, total }: { value: number; total: number }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div className="h-2.5 w-full rounded-full bg-slate-100">
      <div
        className="h-2.5 rounded-full bg-emerald-500 transition-all"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function DashboardView() {
  const { guests, devices } = useSocketContext();
  const allGuests = useMemo(() => Array.from(guests.values()), [guests]);
  const tables = useMemo(() => groupByTable(allGuests), [allGuests]);

  const namedGuests = allGuests.filter((g) => !g.is_empty_seat);
  const checkedInCount = namedGuests.filter((g) => g.checked_in).length;

  const emptyTables = tables.filter((t) => t.isEntirelyEmpty);
  const reviewTables = tables.filter((t) => t.needsReviewGuests.length > 0);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Dashboard</h2>
        <p className="text-sm text-slate-500">
          Live across all {devices.length} connected device{devices.length === 1 ? "" : "s"}.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-baseline justify-between">
          <p className="text-sm font-semibold uppercase tracking-wide text-slate-400">
            Overall check-in progress
          </p>
          <p className="text-2xl font-bold text-slate-900">
            {checkedInCount} / {namedGuests.length}
          </p>
        </div>
        <div className="mt-3">
          <ProgressBar value={checkedInCount} total={namedGuests.length} />
        </div>
        <p className="mt-2 text-xs text-slate-400">
          {namedGuests.length} named guests across {tables.length} tables · {allGuests.length - namedGuests.length}{" "}
          open seats
        </p>
      </div>

      {(emptyTables.length > 0 || reviewTables.length > 0) && (
        <div className="flex flex-col gap-2">
          {emptyTables.length > 0 && (
            <Banner tone="danger" title={`${emptyTables.length} table(s) have no named guests yet`}>
              {emptyTables.map((t) => t.tableLabel).join(", ")} — all seats are currently open capacity.
            </Banner>
          )}
          {reviewTables.map((table) => (
            <Banner
              key={table.tableNumber}
              tone="warning"
              title={`${table.tableLabel} needs review (${table.needsReviewGuests.length} record${table.needsReviewGuests.length === 1 ? "" : "s"})`}
            >
              {table.needsReviewGuests.map((g) => (
                <p key={g.id}>
                  {g.guest_name}: {g.review_note || "Needs confirmation."}
                </p>
              ))}
            </Banner>
          ))}
        </div>
      )}

      <div>
        <h3 className="mb-2 text-lg font-bold text-slate-900">Per-table progress</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {tables.map((table) => (
            <div
              key={table.tableNumber}
              className={`rounded-xl border p-4 shadow-sm ${
                table.isEntirelyEmpty
                  ? "border-rose-200 bg-rose-50"
                  : table.needsReviewGuests.length > 0
                    ? "border-amber-200 bg-amber-50"
                    : "border-slate-200 bg-white"
              }`}
            >
              <div className="flex items-center justify-between">
                <p className="font-semibold text-slate-900">
                  {table.tableLabel}
                  {table.tableTag ? ` · ${table.tableTag}` : ""}
                </p>
                <p className="text-sm font-semibold text-slate-500">
                  {table.checkedInCount}/{table.namedGuests.length}
                </p>
              </div>
              <div className="mt-2">
                <ProgressBar value={table.checkedInCount} total={table.namedGuests.length} />
              </div>
              <p className="mt-2 text-xs text-slate-400">
                {table.emptySeats.length} open seat{table.emptySeats.length === 1 ? "" : "s"}
                {table.isEntirelyEmpty ? " · needs guest names" : ""}
                {table.needsReviewGuests.length > 0 ? " · needs review" : ""}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
