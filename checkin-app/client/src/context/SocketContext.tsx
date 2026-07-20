import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { io, type Socket } from "socket.io-client";
import type {
  CheckinSetAck,
  ConnectionStatus,
  DeviceInfo,
  GuestRecord,
  PendingOp,
} from "../types";
import { getDeviceId, getDeviceName, getServerUrl, newClientOpId } from "../lib/settings";
import { loadQueue, saveQueue } from "../lib/pendingQueue";
import { useToast } from "./ToastContext";

interface SocketContextValue {
  guests: Map<number, GuestRecord>;
  devices: DeviceInfo[];
  connectionStatus: ConnectionStatus;
  pendingIds: Set<number>;
  serverUrl: string;
  setCheckin: (id: number, checkedIn: boolean) => void;
  reconnectWithNewSettings: () => void;
}

const SocketContext = createContext<SocketContextValue | null>(null);

const ACK_TIMEOUT_MS = 6000;
const PERIODIC_FLUSH_MS = 6000;

function ackPromise(
  socket: Socket,
  payload: { id: number; checkedIn: boolean; deviceName: string; clientOpId: string }
): Promise<CheckinSetAck | null> {
  return new Promise((resolve) => {
    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(null);
      }
    }, ACK_TIMEOUT_MS);

    socket.emit("checkin:set", payload, (ack: CheckinSetAck) => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        resolve(ack);
      }
    });
  });
}

export function SocketProvider({ children }: { children: ReactNode }) {
  const { showToast } = useToast();
  const [guests, setGuests] = useState<Map<number, GuestRecord>>(new Map());
  const [devices, setDevices] = useState<DeviceInfo[]>([]);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>("connecting");
  const [pendingOps, setPendingOps] = useState<PendingOp[]>(() => loadQueue());
  const [reconnectTick, setReconnectTick] = useState(0);
  const [serverUrl, setServerUrl] = useState(() => getServerUrl());

  const socketRef = useRef<Socket | null>(null);
  const pendingOpsRef = useRef<PendingOp[]>(pendingOps);
  const flushInFlightRef = useRef(false);

  useEffect(() => {
    pendingOpsRef.current = pendingOps;
    saveQueue(pendingOps);
  }, [pendingOps]);

  const applyGuestUpdate = useCallback((guest: GuestRecord) => {
    setGuests((prev) => {
      const next = new Map(prev);
      next.set(guest.id, guest);
      return next;
    });
  }, []);

  const removePendingOp = useCallback((clientOpId: string) => {
    setPendingOps((prev) => prev.filter((op) => op.clientOpId !== clientOpId));
  }, []);

  const flushQueue = useCallback(async () => {
    if (flushInFlightRef.current) return;
    const socket = socketRef.current;
    if (!socket || !socket.connected) return;

    flushInFlightRef.current = true;
    try {
      const snapshot = [...pendingOpsRef.current];
      for (const op of snapshot) {
        if (!socket.connected) break;
        const ack = await ackPromise(socket, {
          id: op.id,
          checkedIn: op.checkedIn,
          deviceName: op.deviceName,
          clientOpId: op.clientOpId,
        });

        if (ack === null) {
          continue;
        }

        removePendingOp(op.clientOpId);

        if (ack.guest) {
          applyGuestUpdate(ack.guest);
        }

        if (!ack.ok && ack.message) {
          showToast(ack.message, ack.reason === "already_checked_in" ? "warning" : "info");
        } else if (ack.ok) {
          showToast(
            `Synced: ${ack.guest?.guest_name ?? "guest"} ${op.checkedIn ? "checked in" : "checked-in status undone"}.`,
            "success"
          );
        }
      }
    } finally {
      flushInFlightRef.current = false;
    }
  }, [applyGuestUpdate, removePendingOp, showToast]);

  useEffect(() => {
    const url = getServerUrl();
    setServerUrl(url);

    const socket = io(url, {
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionDelay: 800,
      reconnectionDelayMax: 5000,
      timeout: 8000,
      query: {
        deviceId: getDeviceId(),
        deviceName: getDeviceName(),
      },
    });
    socketRef.current = socket;
    setConnectionStatus((prev) => (prev === "connected" ? "reconnecting" : "connecting"));

    socket.on("connect", () => {
      setConnectionStatus("connected");
      flushQueue();
    });

    socket.on("disconnect", () => {
      setConnectionStatus(navigator.onLine ? "reconnecting" : "offline");
    });

    socket.io.on("reconnect_attempt", () => {
      setConnectionStatus((prev) => (prev === "offline" ? "offline" : "reconnecting"));
    });

    socket.on("connect_error", () => {
      setConnectionStatus(navigator.onLine ? "reconnecting" : "offline");
    });

    socket.on("state:full", (payload: { guests: GuestRecord[] }) => {
      setGuests(() => {
        const next = new Map<number, GuestRecord>();
        for (const guest of payload.guests) {
          next.set(guest.id, guest);
        }
        // Re-apply any not-yet-confirmed local intents on top of the authoritative
        // snapshot so the UI doesn't flicker back before the queue is flushed.
        for (const op of pendingOpsRef.current) {
          const base = next.get(op.id);
          if (base) {
            next.set(op.id, {
              ...base,
              checked_in: op.checkedIn,
              checked_in_by: op.checkedIn ? op.deviceName : null,
              checked_in_at: op.checkedIn ? op.createdAt : null,
            });
          }
        }
        return next;
      });
      flushQueue();
    });

    socket.on("state:update", (payload: { guest: GuestRecord }) => {
      applyGuestUpdate(payload.guest);
    });

    socket.on("devices:update", (payload: { devices: DeviceInfo[] }) => {
      setDevices(payload.devices);
    });

    const handleOnline = () => {
      setConnectionStatus((prev) => (prev === "connected" ? prev : "reconnecting"));
      if (!socket.connected) socket.connect();
      flushQueue();
    };
    const handleOffline = () => setConnectionStatus("offline");
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    const flushInterval = window.setInterval(() => {
      if (pendingOpsRef.current.length > 0) flushQueue();
    }, PERIODIC_FLUSH_MS);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.clearInterval(flushInterval);
      socket.disconnect();
      socketRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reconnectTick]);

  const setCheckin = useCallback(
    (id: number, checkedIn: boolean) => {
      const current = guests.get(id);
      if (!current) return;

      if (checkedIn && current.checked_in) {
        showToast(`Already checked in by ${current.checked_in_by ?? "another device"}.`, "warning");
        return;
      }
      if (!checkedIn && !current.checked_in) {
        return;
      }

      const deviceName = getDeviceName();
      const clientOpId = newClientOpId();
      const now = new Date().toISOString();

      applyGuestUpdate({
        ...current,
        checked_in: checkedIn,
        checked_in_by: checkedIn ? deviceName : null,
        checked_in_at: checkedIn ? now : null,
      });

      setPendingOps((prev) => [
        ...prev.filter((op) => op.id !== id),
        { clientOpId, id, checkedIn, deviceName, createdAt: now },
      ]);

      window.setTimeout(() => flushQueue(), 0);
    },
    [applyGuestUpdate, flushQueue, guests, showToast]
  );

  const reconnectWithNewSettings = useCallback(() => {
    setReconnectTick((tick) => tick + 1);
  }, []);

  const pendingIds = useMemo(() => new Set(pendingOps.map((op) => op.id)), [pendingOps]);

  const value = useMemo<SocketContextValue>(
    () => ({
      guests,
      devices,
      connectionStatus,
      pendingIds,
      serverUrl,
      setCheckin,
      reconnectWithNewSettings,
    }),
    [connectionStatus, devices, guests, pendingIds, reconnectWithNewSettings, serverUrl, setCheckin]
  );

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}

export function useSocketContext(): SocketContextValue {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error("useSocketContext must be used within SocketProvider");
  return ctx;
}
