import { Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { SearchView } from "./views/SearchView";
import { TableLookupView } from "./views/TableLookupView";
import { DashboardView } from "./views/DashboardView";
import { SettingsView } from "./views/SettingsView";
import { hasDeviceName } from "./lib/settings";

export default function App() {
  const defaultRoute = hasDeviceName() ? "/search" : "/settings";

  return (
    <Routes>
      <Route path="/" element={<AppShell />}>
        <Route index element={<Navigate to={defaultRoute} replace />} />
        <Route path="search" element={<SearchView />} />
        <Route path="tables" element={<TableLookupView />} />
        <Route path="dashboard" element={<DashboardView />} />
        <Route path="settings" element={<SettingsView />} />
        <Route path="*" element={<Navigate to={defaultRoute} replace />} />
      </Route>
    </Routes>
  );
}
