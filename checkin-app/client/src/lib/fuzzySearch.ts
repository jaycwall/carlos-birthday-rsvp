import Fuse from "fuse.js";
import type { GuestRecord } from "../types";

export function createGuestSearchIndex(guests: GuestRecord[]): Fuse<GuestRecord> {
  const searchable = guests.filter((g) => !g.is_empty_seat && g.guest_name.trim() !== "");
  return new Fuse(searchable, {
    keys: ["guest_name"],
    threshold: 0.2,
    distance: 60,
    ignoreLocation: true,
    minMatchCharLength: 2,
  });
}

export function searchGuests(index: Fuse<GuestRecord>, query: string): GuestRecord[] {
  const trimmed = query.trim();
  if (trimmed.length === 0) return [];
  return index.search(trimmed).map((result) => result.item);
}
