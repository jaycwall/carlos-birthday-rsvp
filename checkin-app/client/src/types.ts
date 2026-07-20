export interface GuestRecord {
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
  checked_in_by: string | null;
  checked_in_at: string | null;
}

export type ConnectionStatus = "connecting" | "connected" | "reconnecting" | "offline";

export interface DeviceInfo {
  socketId: string;
  deviceName: string;
  connectedAt: string;
}

export type CheckinSetFailureReason =
  | "already_checked_in"
  | "not_checked_in"
  | "not_found"
  | "is_empty_seat";

export interface CheckinSetAck {
  ok: boolean;
  clientOpId: string;
  reason?: CheckinSetFailureReason;
  guest?: GuestRecord;
  message?: string;
}

export interface PendingOp {
  clientOpId: string;
  id: number;
  checkedIn: boolean;
  deviceName: string;
  createdAt: string;
}
