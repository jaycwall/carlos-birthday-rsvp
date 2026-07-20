import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, "..", "data");
const DB_PATH = path.join(DATA_DIR, "checkin_state.sqlite3");

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");

db.exec(`
  CREATE TABLE IF NOT EXISTS checkins (
    id INTEGER PRIMARY KEY,
    checked_in INTEGER NOT NULL DEFAULT 0,
    checked_in_by TEXT,
    checked_in_at TEXT
  );
`);

export interface CheckinRow {
  id: number;
  checked_in: number;
  checked_in_by: string | null;
  checked_in_at: string | null;
}

const getAllStmt = db.prepare<[], CheckinRow>("SELECT * FROM checkins");
const upsertStmt = db.prepare(`
  INSERT INTO checkins (id, checked_in, checked_in_by, checked_in_at)
  VALUES (@id, @checked_in, @checked_in_by, @checked_in_at)
  ON CONFLICT(id) DO UPDATE SET
    checked_in = excluded.checked_in,
    checked_in_by = excluded.checked_in_by,
    checked_in_at = excluded.checked_in_at
`);

export function loadPersistedCheckins(): Map<number, CheckinRow> {
  const rows = getAllStmt.all();
  const map = new Map<number, CheckinRow>();
  for (const row of rows) {
    map.set(row.id, row);
  }
  return map;
}

export function persistCheckin(
  id: number,
  checkedIn: boolean,
  checkedInBy: string | null,
  checkedInAt: string | null
): void {
  upsertStmt.run({
    id,
    checked_in: checkedIn ? 1 : 0,
    checked_in_by: checkedInBy,
    checked_in_at: checkedInAt,
  });
}

export function closeDb(): void {
  db.close();
}

export { DB_PATH };
export default db;
