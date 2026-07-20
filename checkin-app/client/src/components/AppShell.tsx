import { NavLink, Outlet } from "react-router-dom";
import { useSocketContext } from "../context/SocketContext";
import { StatusIndicator } from "./StatusIndicator";
import { getDeviceName } from "../lib/settings";

const TABS = [
  { to: "/search", label: "Search" },
  { to: "/tables", label: "Tables" },
  { to: "/dashboard", label: "Dashboard" },
  { to: "/settings", label: "Settings" },
];

export function AppShell() {
  const { connectionStatus, pendingIds, devices } = useSocketContext();

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div>
            <h1 className="text-lg font-bold text-slate-900">Guest Check-In</h1>
            <p className="text-xs text-slate-400">
              {getDeviceName()} · {devices.length} device{devices.length === 1 ? "" : "s"} connected
            </p>
          </div>
          <StatusIndicator status={connectionStatus} pendingCount={pendingIds.size} />
        </div>
        <nav className="mx-auto flex max-w-5xl gap-1 px-4 pb-2">
          {TABS.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) =>
                `rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  isActive ? "bg-slate-900 text-white" : "text-slate-500 hover:bg-slate-100"
                }`
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
