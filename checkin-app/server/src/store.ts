import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadPersistedCheckins, persistCheckin } from "./db.js";
import type { CheckinSetFailureReason, GuestRecord } from "./types.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SEED_PATH = path.join(__dirname, "..", "data", "guest_table_data.json");

interface SeedRecord {
  id: number;
  table_number: string;
  table_label: string;
  table_tag: string;
  seat_number: number;
  guest_name: string;
  phone: string;
  checked_in: boolean;
  is_empty_seat: boolean;
  needs_review: boolean;
  review_note: string;
}

const guests = new Map<number, GuestRecord>();

export function initStore(): { count: number; restoredCheckins: number } {
  const raw = fs.readFileSync(SEED_PATH, "utf-8");
  const seed: SeedRecord[] = JSON.parse(raw);
  const persisted = loadPersistedCheckins();

  guests.clear();
  let restoredCheckins = 0;

  for (const record of seed) {
    const persistedRow = persisted.get(record.id);
    const checkedIn = persistedRow ? persistedRow.checked_in === 1 : record.checked_in;
    if (persistedRow && persistedRow.checked_in === 1) {
      restoredCheckins += 1;
    }
    guests.set(record.id, {
      ...record,
      checked_in: checkedIn,
      checked_in_by: persistedRow?.checked_in_by ?? null,
      checked_in_at: persistedRow?.checked_in_at ?? null,
    });
  }

  return { count: guests.size, restoredCheckins };
}

export function getAllGuests(): GuestRecord[] {
  return Array.from(guests.values()).sort((a, b) => a.id - b.id);
}

export function getGuest(id: number): GuestRecord | undefined {
  return guests.get(id);
}

export interface SetCheckinResult {
  ok: boolean;
  reason?: CheckinSetFailureReason;
  guest?: GuestRecord;
}

export function setCheckin(
  id: number,
  checkedIn: boolean,
  deviceName: string
): SetCheckinResult {
  const guest = guests.get(id);
  if (!guest) {
    return { ok: false, reason: "not_found" };
  }
  if (guest.is_empty_seat) {
    return { ok: false, reason: "is_empty_seat" };
  }

  if (checkedIn && guest.checked_in) {
    return { ok: false, reason: "already_checked_in", guest };
  }
  if (!checkedIn && !guest.checked_in) {
    return { ok: false, reason: "not_checked_in", guest };
  }

  const now = new Date().toISOString();
  guest.checked_in = checkedIn;
  guest.checked_in_by = checkedIn ? deviceName : null;
  guest.checked_in_at = checkedIn ? now : null;

  persistCheckin(id, checkedIn, guest.checked_in_by, guest.checked_in_at);

  return { ok: true, guest };
}
