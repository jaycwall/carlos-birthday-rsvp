import { useMemo, useState } from "react";
import { useSocketContext } from "../context/SocketContext";
import { createGuestSearchIndex, searchGuests } from "../lib/fuzzySearch";
import { GuestRow } from "../components/GuestRow";

export function SearchView() {
  const { guests, pendingIds, setCheckin } = useSocketContext();
  const [query, setQuery] = useState("");

  const guestList = useMemo(() => Array.from(guests.values()), [guests]);
  const index = useMemo(() => createGuestSearchIndex(guestList), [guestList]);
  const results = useMemo(() => searchGuests(index, query), [index, query]);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Guest search</h2>
        <p className="text-sm text-slate-500">
          Type a guest's name to find their table and check them in. Matches anywhere in the name.
        </p>
      </div>

      <input
        type="text"
        autoFocus
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Start typing a guest name…"
        className="w-full rounded-xl border border-slate-300 px-4 py-3.5 text-lg shadow-sm focus:border-slate-900 focus:outline-none"
      />

      {query.trim().length > 0 && (
        <p className="text-sm text-slate-500">
          {results.length} match{results.length === 1 ? "" : "es"} for "{query.trim()}"
        </p>
      )}

      <div className="flex flex-col gap-2">
        {results.map((guest) => (
          <GuestRow
            key={guest.id}
            guest={guest}
            pending={pendingIds.has(guest.id)}
            onToggle={setCheckin}
          />
        ))}
        {query.trim().length > 0 && results.length === 0 && (
          <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-400">
            No guests match "{query.trim()}". Check spelling or try a shorter name.
          </p>
        )}
      </div>
    </div>
  );
}
