# Guest Check-In App

A real-time, multi-device guest check-in tool for events. One laptop acts as the **host**
(runs the server); staff tablets connect to it over local WiFi as browser clients. No
internet connection is required — everything runs on your local network.

Built for Carlos Ahenkorah's 60th birthday, but generic to any seated event with a guest
list organized by table and seat.

## How it works

- The **host laptop** runs a Node.js server that loads the guest list, keeps the
  live check-in state in memory, and persists every check-in to a local SQLite file so
  nothing is lost if the server restarts.
- Each **tablet** opens a normal web browser to the host laptop's address and gets the
  check-in app. All tablets talk to the host over Socket.io, so a check-in on one tablet
  appears on every other tablet within a second.
- The server is the single source of truth: if two tablets tap "Check in" on the same
  guest at nearly the same moment, only the first one wins. The second tablet is told
  **"Already checked in by [device name]"** instead of silently re-toggling the guest.
- If a tablet loses WiFi mid-event, it keeps working offline: taps are queued locally
  (with a "pending sync" badge) and automatically sent to the server the instant the
  connection comes back.

## Project layout

```
checkin-app/
  server/   Express + Socket.io + SQLite backend, seeded from guest_table_data.json
  client/   React + TypeScript + Tailwind frontend (Vite)
```

## Requirements

- [Node.js](https://nodejs.org/) 18 or newer (Node 20+ recommended) installed on the
  **host laptop only**. Tablets need nothing installed — just a modern browser
  (Safari, Chrome, Firefox all work).
- The host laptop and all tablets connected to the **same WiFi network** (a phone
  hotspot works too — it doesn't need internet access, just a local network).

## 1. One-time setup (on the host laptop)

```bash
cd checkin-app
npm install
```

This installs dependencies for both the `server` and `client` packages (npm workspaces
handles both from the root `package.json`).

## 2. Start the host server

For the event itself, build the frontend once and run everything from a single command
and a single port — this is the simplest and most reliable option:

```bash
npm run start
```

This builds the React app and starts the server on **port 4000**. You'll see output like:

```
=== Guest Check-In Server ===
Listening on port 4000
Reachable at:
  http://localhost:4000  (this machine)
  http://192.168.1.42:4000  (on the local network)
==============================
```

**That `192.168.1.42` (or similar) is the address every tablet needs to type into its
browser.** It will be different at every venue — that's expected, and normal.

Leave this terminal window open for the entire event. Closing it stops the server (and
disconnects every tablet). If you need to restart the server, all check-in progress is
safely restored from the SQLite file (`server/data/checkin_state.sqlite3`) automatically.

### If you don't already know the host laptop's local IP

The server prints it on startup (see above). If you need to find it manually:

- **macOS**: System Settings → Wi-Fi → Details (or run `ipconfig getifaddr en0` in
  Terminal)
- **Windows**: Open Command Prompt and run `ipconfig`, look for "IPv4 Address" under
  your active WiFi adapter
- **Linux**: Run `hostname -I` or `ip addr`

### Alternative: run frontend and backend separately (for development)

```bash
npm run dev
```

This runs the backend on port 4000 and a hot-reloading frontend dev server on port
5173 at the same time. Useful while making changes to the app itself, not recommended
for the actual event (the single-port `npm run start` flow is simpler and has one less
thing to misconfigure on the night).

## 3. Connect each tablet

On every tablet's browser:

1. Make sure the tablet is on the **same WiFi network** as the host laptop.
2. Open the browser and go to `http://<host-ip>:4000` (using the address the server
   printed in step 2 — e.g. `http://192.168.1.42:4000`).
3. The app loads. On first use it will ask for a **device/station name** (e.g. "Door
   Tablet 1") in Settings — this is shown to other tablets as "checked in by ___" so
   staff can tell which station checked someone in.
4. Bookmark the page or add it to the home screen (Share → Add to Home Screen on
   iPad/Safari) so staff can relaunch it quickly without retyping the address.
5. Check the status indicator at the top of the screen — it should say **Connected**
   (green). If it says Reconnecting or Offline, double-check WiFi and the address in
   Settings.

If a tablet was ever pointed at a different IP (e.g. tested at home beforehand), open
its **Settings** tab and update the Host/IP field, then tap "Save & reconnect."

## Using the app

- **Search** — type any part of a guest's name (handles typos and mid-name matches,
  e.g. "kwarko" finds "James Kwarko"). Tap **Check in** to check a guest in. If someone
  is already checked in, the button is disabled and tapping it shows who checked them
  in instead of re-toggling. A small **Undo** link below a checked-in guest lets staff
  correct a mistaken check-in.
- **Tables** — pick a table from the list to see every named guest at it, how many of
  them are checked in, and how many open (unassigned) seats remain.
- **Dashboard** — overall and per-table check-in progress in real time, plus banners
  for any table that has no named guests yet or has a flagged "needs review" record
  (e.g. a guest tentatively assigned to a table pending confirmation).
- **Settings** — configure the host IP/port this tablet connects to, set this device's
  station name, and see how many devices are currently connected.

## Data

Seed data lives at `server/data/guest_table_data.json` (612 seat records across 61
tables; each table has exactly 10 seats). Rows with `is_empty_seat: true` represent
open, unassigned capacity — they're excluded from search and from "named guest" counts,
but included in each table's total seat/open-seat counts.

Check-in state (who's checked in, by whom, and when) is stored separately in
`server/data/checkin_state.sqlite3`, keyed by seat `id`. This means you can safely edit
`guest_table_data.json` between runs (e.g. to fix a typo or add a name) without losing
already-recorded check-ins for unrelated seats — as long as `id` values are unchanged.

To reset all check-ins before the event (e.g. after testing), delete the SQLite file
and restart the server:

```bash
rm server/data/checkin_state.sqlite3 server/data/checkin_state.sqlite3-shm server/data/checkin_state.sqlite3-wal
npm run start
```

## Troubleshooting

- **A tablet can't connect / shows "Offline"**: confirm it's on the same WiFi as the
  host laptop, confirm the IP in Settings matches what the server printed, and try the
  "Test connection" button in Settings.
- **The host laptop's IP changed mid-event** (e.g. it reconnected to WiFi): check the
  server's terminal output for the new IP, and update it in each tablet's Settings.
  Existing check-in data is unaffected — only the network address changed.
- **Some laptops/firewalls block incoming connections by default**: if tablets can't
  reach the host even on the same WiFi, check the host laptop's firewall settings and
  allow incoming connections on port 4000 (or whichever `PORT` you configured).
- **Want a different port?** Run the server with `PORT=5000 npm run start:server-only`
  (after building the client once with `npm run build`), and use that port on every
  tablet's Settings screen.
