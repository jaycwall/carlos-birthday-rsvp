import { useState } from "react";
import { useSocketContext } from "../context/SocketContext";
import { useToast } from "../context/ToastContext";
import {
  getConnectionSettings,
  getDeviceName,
  saveConnectionSettings,
  saveDeviceName,
} from "../lib/settings";

export function SettingsView() {
  const { connectionStatus, devices, serverUrl, reconnectWithNewSettings } = useSocketContext();
  const { showToast } = useToast();
  const initial = getConnectionSettings();
  const [host, setHost] = useState(initial.host);
  const [port, setPort] = useState(initial.port);
  const [deviceName, setDeviceName] = useState(getDeviceName());
  const [checking, setChecking] = useState(false);

  const handleSave = () => {
    saveConnectionSettings({ host, port });
    saveDeviceName(deviceName);
    reconnectWithNewSettings();
    showToast("Settings saved. Reconnecting to server…", "success");
  };

  const handleUseThisPage = () => {
    setHost(window.location.hostname);
    if (window.location.port) setPort(window.location.port);
  };

  const handleTestConnection = async () => {
    setChecking(true);
    try {
      const protocol = window.location.protocol === "https:" ? "https:" : "http:";
      const res = await fetch(`${protocol}//${host}:${port}/api/health`, { mode: "cors" });
      if (res.ok) {
        showToast("Server reachable ✓", "success");
      } else {
        showToast(`Server responded with status ${res.status}`, "warning");
      }
    } catch {
      showToast("Could not reach that host/port. Check the IP and that the server is running.", "warning");
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Settings</h2>
        <p className="text-sm text-slate-500">
          Point this tablet at the host laptop's local IP address. Every device on the same WiFi should use
          the same host/port.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="mb-3 font-semibold text-slate-900">Host server</h3>
        <label className="mb-3 block">
          <span className="mb-1 block text-sm font-medium text-slate-600">Host / IP address</span>
          <input
            value={host}
            onChange={(e) => setHost(e.target.value)}
            placeholder="e.g. 192.168.1.42"
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base focus:border-slate-900 focus:outline-none"
          />
        </label>
        <label className="mb-4 block">
          <span className="mb-1 block text-sm font-medium text-slate-600">Port</span>
          <input
            value={port}
            onChange={(e) => setPort(e.target.value)}
            placeholder="4000"
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base focus:border-slate-900 focus:outline-none"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleUseThisPage}
            type="button"
            className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-medium text-slate-600"
          >
            Use this page's address
          </button>
          <button
            onClick={handleTestConnection}
            type="button"
            disabled={checking}
            className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-medium text-slate-600 disabled:opacity-50"
          >
            {checking ? "Testing…" : "Test connection"}
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="mb-3 font-semibold text-slate-900">This device</h3>
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-slate-600">
            Device / station name (shown to other devices as "checked in by…")
          </span>
          <input
            value={deviceName}
            onChange={(e) => setDeviceName(e.target.value)}
            placeholder="e.g. Door Tablet 1"
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base focus:border-slate-900 focus:outline-none"
          />
        </label>
      </div>

      <button
        onClick={handleSave}
        type="button"
        className="rounded-lg bg-slate-900 px-4 py-3 text-base font-semibold text-white"
      >
        Save &amp; reconnect
      </button>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="mb-2 font-semibold text-slate-900">Current status</h3>
        <dl className="grid grid-cols-2 gap-y-1 text-sm">
          <dt className="text-slate-500">Connection</dt>
          <dd className="text-right font-medium text-slate-800">{connectionStatus}</dd>
          <dt className="text-slate-500">Connected to</dt>
          <dd className="truncate text-right font-medium text-slate-800">{serverUrl}</dd>
          <dt className="text-slate-500">Devices online</dt>
          <dd className="text-right font-medium text-slate-800">{devices.length}</dd>
        </dl>
        {devices.length > 0 && (
          <ul className="mt-3 flex flex-col gap-1 border-t border-slate-100 pt-3 text-sm text-slate-600">
            {devices.map((d) => (
              <li key={d.socketId} className="flex justify-between">
                <span>{d.deviceName}</span>
                <span className="text-slate-400">
                  since {new Date(d.connectedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
