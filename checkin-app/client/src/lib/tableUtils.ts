import type { GuestRecord } from "../types";

export interface TableGroup {
  tableNumber: string;
  tableLabel: string;
  tableTag: string;
  seats: GuestRecord[];
  namedGuests: GuestRecord[];
  emptySeats: GuestRecord[];
  checkedInCount: number;
  needsReviewGuests: GuestRecord[];
  isEntirelyEmpty: boolean;
}

export function groupByTable(guests: GuestRecord[]): TableGroup[] {
  const byTable = new Map<string, GuestRecord[]>();
  for (const guest of guests) {
    const bucket = byTable.get(guest.table_number);
    if (bucket) {
      bucket.push(guest);
    } else {
      byTable.set(guest.table_number, [guest]);
    }
  }

  const groups: TableGroup[] = [];
  for (const [tableNumber, seats] of byTable) {
    const sortedSeats = [...seats].sort((a, b) => a.seat_number - b.seat_number);
    const namedGuests = sortedSeats.filter((g) => !g.is_empty_seat);
    const emptySeats = sortedSeats.filter((g) => g.is_empty_seat);
    groups.push({
      tableNumber,
      tableLabel: sortedSeats[0]?.table_label ?? `Table ${tableNumber}`,
      tableTag: sortedSeats[0]?.table_tag ?? "",
      seats: sortedSeats,
      namedGuests,
      emptySeats,
      checkedInCount: namedGuests.filter((g) => g.checked_in).length,
      needsReviewGuests: sortedSeats.filter((g) => g.needs_review),
      isEntirelyEmpty: namedGuests.length === 0,
    });
  }

  return groups.sort((a, b) => compareTableNumbers(a.tableNumber, b.tableNumber));
}

/** Natural sort for table numbers like "1", "2", "16-2", "23", "27" */
export function compareTableNumbers(a: string, b: string): number {
  const parse = (value: string): [number, string] => {
    const match = value.match(/^(\d+)(.*)$/);
    if (!match) return [Number.MAX_SAFE_INTEGER, value];
    return [Number(match[1]), match[2] ?? ""];
  };
  const [aNum, aSuffix] = parse(a);
  const [bNum, bSuffix] = parse(b);
  if (aNum !== bNum) return aNum - bNum;
  return aSuffix.localeCompare(bSuffix);
}
