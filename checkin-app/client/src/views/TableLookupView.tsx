import { useMemo, useState } from "react";
import { useSocketContext } from "../context/SocketContext";
import { groupByTable } from "../lib/tableUtils";
import { GuestRow } from "../components/GuestRow";
import { Banner } from "../components/Banner";

export function TableLookupView() {
  const { guests, pendingIds, setCheckin } = useSocketContext();
  const tables = useMemo(() => groupByTable(Array.from(guests.values())), [guests]);
  const [selected, setSelected] = useState<string>("");

  const activeTable = tables.find((t) => t.tableNumber === selected) ?? tables[0];

  return (
    <div className="flex flex-col gap-4 md:flex-row md:gap-6">
      <aside className="md:w-64">
        <h2 className="mb-2 text-xl font-bold text-slate-900">Tables</h2>
        <div className="flex flex-col gap-1 md:max-h-[70vh] md:overflow-y-auto">
          {tables.map((table) => {
            const isActive = table.tableNumber === activeTable?.tableNumber;
            return (
              <button
                key={table.tableNumber}
                onClick={() => setSelected(table.tableNumber)}
                className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-medium transition ${
                  isActive ? "bg-slate-900 text-white" : "bg-white text-slate-700 hover:bg-slate-100"
                }`}
              >
                <span className="truncate">
                  {table.tableLabel}
                  {table.tableTag ? ` (${table.tableTag})` : ""}
                </span>
                <span className={`ml-2 flex-shrink-0 text-xs ${isActive ? "text-slate-300" : "text-slate-400"}`}>
                  {table.checkedInCount}/{table.namedGuests.length}
                </span>
              </button>
            );
          })}
        </div>
      </aside>

      <section className="flex-1">
        {activeTable ? (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-2xl font-bold text-slate-900">
                {activeTable.tableLabel}
                {activeTable.tableTag ? ` · ${activeTable.tableTag}` : ""}
              </h3>
              <p className="text-sm font-semibold text-slate-500">
                {activeTable.checkedInCount} of {activeTable.namedGuests.length} checked in ·{" "}
                {activeTable.emptySeats.length} open seat{activeTable.emptySeats.length === 1 ? "" : "s"}
              </p>
            </div>

            {activeTable.isEntirelyEmpty && (
              <Banner tone="danger" title="This table has no named guests yet">
                All {activeTable.seats.length} seats are currently open capacity. Add guest names before the
                event if this table is expected to be used.
              </Banner>
            )}

            {activeTable.needsReviewGuests.map((guest) => (
              <Banner key={guest.id} tone="warning" title={`Needs review: ${guest.guest_name}`}>
                {guest.review_note || "This assignment needs to be confirmed by staff."}
              </Banner>
            ))}

            <div className="flex flex-col gap-2">
              {activeTable.namedGuests.length === 0 && (
                <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-400">
                  No named guests assigned to this table.
                </p>
              )}
              {activeTable.namedGuests.map((guest) => (
                <GuestRow
                  key={guest.id}
                  guest={guest}
                  showTable={false}
                  pending={pendingIds.has(guest.id)}
                  onToggle={setCheckin}
                />
              ))}
            </div>

            {activeTable.emptySeats.length > 0 && (
              <p className="text-xs text-slate-400">
                Seats {activeTable.emptySeats.map((s) => s.seat_number).join(", ")} are unassigned open
                capacity.
              </p>
            )}
          </div>
        ) : (
          <p className="text-sm text-slate-400">Loading tables…</p>
        )}
      </section>
    </div>
  );
}
