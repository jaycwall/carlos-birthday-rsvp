import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
import os from "node:os";
import express from "express";
import cors from "cors";
import { createServer } from "node:http";
import { Server } from "socket.io";
import { initStore, getAllGuests, setCheckin } from "./store.js";
import type { CheckinSetAck, CheckinSetRequest, DeviceInfo } from "./types.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 4000;
const CLIENT_DIST = path.join(__dirname, "..", "..", "client", "dist");

const { count, restoredCheckins } = initStore();
console.log(`[store] loaded ${count} seat records (${restoredCheckins} restored as checked in from previous run)`);

const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

app.get("/api/state", (_req, res) => {
  res.json({ guests: getAllGuests() });
});

if (fs.existsSync(CLIENT_DIST)) {
  app.use(express.static(CLIENT_DIST));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api")) {
      next();
      return;
    }
    res.sendFile(path.join(CLIENT_DIST, "index.html"));
  });
} else {
  app.get("/", (_req, res) => {
    res.send(
      "Guest check-in server is running. Client build not found — run 'npm run build' in /client, or run the client dev server separately with 'npm run dev'."
    );
  });
}

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: "*" },
  maxHttpBufferSize: 1e6,
});

const devices = new Map<string, DeviceInfo>();

function broadcastDevices() {
  io.emit("devices:update", { devices: Array.from(devices.values()) });
}

io.on("connection", (socket) => {
  const deviceName =
    typeof socket.handshake.query.deviceName === "string"
      ? socket.handshake.query.deviceName
      : "Unknown device";

  devices.set(socket.id, {
    socketId: socket.id,
    deviceName,
    connectedAt: new Date().toISOString(),
  });
  broadcastDevices();

  console.log(`[socket] connected: ${socket.id} (${deviceName}); total connected: ${devices.size}`);

  socket.emit("state:full", { guests: getAllGuests(), serverTime: new Date().toISOString() });

  socket.on(
    "checkin:set",
    (payload: CheckinSetRequest, ack?: (response: CheckinSetAck) => void) => {
      const { id, checkedIn, deviceName: requesterDevice, clientOpId } = payload || {};

      if (typeof id !== "number" || typeof checkedIn !== "boolean" || !clientOpId) {
        ack?.({ ok: false, clientOpId: clientOpId ?? "unknown", message: "Malformed request" });
        return;
      }

      const result = setCheckin(id, checkedIn, requesterDevice || "Unknown device");

      if (result.ok && result.guest) {
        io.emit("state:update", { guest: result.guest });
        ack?.({ ok: true, clientOpId, guest: result.guest });
        console.log(
          `[checkin] #${id} set to ${checkedIn} by ${requesterDevice} -> broadcast`
        );
      } else {
        let message = "Unable to update check-in status.";
        if (result.reason === "already_checked_in" && result.guest) {
          message = `Already checked in by ${result.guest.checked_in_by ?? "another device"}.`;
        } else if (result.reason === "not_checked_in") {
          message = "Guest is not currently checked in.";
        } else if (result.reason === "not_found") {
          message = "Guest record not found.";
        } else if (result.reason === "is_empty_seat") {
          message = "This seat has no guest assigned.";
        }
        ack?.({
          ok: false,
          clientOpId,
          reason: result.reason,
          guest: result.guest,
          message,
        });
        console.log(`[checkin] #${id} rejected (${result.reason}) requested by ${requesterDevice}`);
      }
    }
  );

  socket.on("disconnect", () => {
    devices.delete(socket.id);
    broadcastDevices();
    console.log(`[socket] disconnected: ${socket.id}; total connected: ${devices.size}`);
  });
});

httpServer.listen(PORT, "0.0.0.0", () => {
  const addresses = getLanAddresses();
  console.log("\n=== Guest Check-In Server ===");
  console.log(`Listening on port ${PORT}`);
  console.log("Reachable at:");
  console.log(`  http://localhost:${PORT}  (this machine)`);
  for (const addr of addresses) {
    console.log(`  http://${addr}:${PORT}  (on the local network)`);
  }
  console.log("==============================\n");
});

function getLanAddresses(): string[] {
  const interfaces = os.networkInterfaces();
  const addresses: string[] = [];
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name] ?? []) {
      if (iface.family === "IPv4" && !iface.internal) {
        addresses.push(iface.address);
      }
    }
  }
  return addresses;
}
