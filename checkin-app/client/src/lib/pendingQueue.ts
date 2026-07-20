import type { PendingOp } from "../types";

const QUEUE_KEY = "checkin.pendingQueue";

export function loadQueue(): PendingOp[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveQueue(queue: PendingOp[]): void {
  localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
}
