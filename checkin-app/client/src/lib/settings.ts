const HOST_KEY = "checkin.host";
const PORT_KEY = "checkin.port";
const DEVICE_NAME_KEY = "checkin.deviceName";
const DEVICE_ID_KEY = "checkin.deviceId";

export interface ConnectionSettings {
  host: string;
  port: string;
}

function defaultHost(): string {
  return window.location.hostname || "localhost";
}

function defaultPort(): string {
  // If the client was loaded from the host server itself (production build served
  // by Express), reuse the page's port. Otherwise fall back to the server's default.
  if (window.location.port && window.location.port !== "5173") {
    return window.location.port;
  }
  return "4000";
}

export function getConnectionSettings(): ConnectionSettings {
  const host = localStorage.getItem(HOST_KEY) ?? defaultHost();
  const port = localStorage.getItem(PORT_KEY) ?? defaultPort();
  return { host, port };
}

export function saveConnectionSettings(settings: ConnectionSettings): void {
  localStorage.setItem(HOST_KEY, settings.host.trim());
  localStorage.setItem(PORT_KEY, settings.port.trim());
}

export function resetConnectionSettings(): ConnectionSettings {
  localStorage.removeItem(HOST_KEY);
  localStorage.removeItem(PORT_KEY);
  return getConnectionSettings();
}

export function getServerUrl(): string {
  const { host, port } = getConnectionSettings();
  const protocol = window.location.protocol === "https:" ? "https:" : "http:";
  return `${protocol}//${host}:${port}`;
}

function randomId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function getDeviceId(): string {
  let id = localStorage.getItem(DEVICE_ID_KEY);
  if (!id) {
    id = randomId();
    localStorage.setItem(DEVICE_ID_KEY, id);
  }
  return id;
}

export function getDeviceName(): string {
  return localStorage.getItem(DEVICE_NAME_KEY) ?? "Unnamed device";
}

export function saveDeviceName(name: string): void {
  localStorage.setItem(DEVICE_NAME_KEY, name.trim() || "Unnamed device");
}

export function hasDeviceName(): boolean {
  return localStorage.getItem(DEVICE_NAME_KEY) !== null;
}

export function newClientOpId(): string {
  return randomId();
}
