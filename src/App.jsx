import {
  lazy,
  Suspense,
  useEffect,
  useState,
} from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import DashboardLayout from "./layouts/DashboardLayout";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import Players from "./pages/Players";
import Map from "./pages/Map";
import Placeholder from "./pages/Placeholder";
import Inventory from "./pages/Inventory";
import PortalModule from "./pages/PortalModule";
import Roll from "./pages/Roll";
import Crash from "./pages/Crash";
import Blackjack from "./pages/Blackjack";
import Economy from "./pages/Economy";
import AccountManagement from "./pages/AccountManagement";
import AccessManagement from "./pages/AccessManagement";
import AuditLogs from "./pages/AuditLogs";
import { getCurrentUser, getServerStatus, logout } from "./services/api";

const VoiceChat = lazy(() => import("./pages/VoiceChat"));

const PAGE_ROUTES = {
  dashboard: "/dashboard",
  players: "/players",
  map: "/map",
  voice: "/voice",
  inventory: "/inventory",
  "game-roll": "/games/roll",
  "game-crash": "/games/crash",
  "game-blackjack": "/games/blackjack",
  "game-crates": "/games/crates",
  "shop-coins": "/shop/coins",
  "shop-crates": "/shop/crates",
  "shop-premium": "/shop/premium",
  "shop-market": "/shop/market",
  "dino-market": "/dinosaurs/market",
  mutations: "/dinosaurs/mutations",
  account: "/account",
  economy: "/management/economy",
  admins: "/management/admins",
  server: "/management/server",
  logs: "/management/logs",
  rcon: "/management/rcon",
  settings: "/settings",
};

const ROUTE_PAGES = Object.fromEntries(
  Object.entries(PAGE_ROUTES).map(([page, route]) => [route, page]),
);

function AuthenticatedApp() {
  const navigate = useNavigate();
  const location = useLocation();
  const [status, setStatus] = useState(null);
  const [apiError, setApiError] = useState(false);
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const activePage = ROUTE_PAGES[location.pathname] ?? "dashboard";

  useEffect(() => {
    let active = true;

    const timer =
      window.setTimeout(() => {
        if (active) {
          setUser(null);
          setAuthLoading(false);
        }
      }, 10000);

    getCurrentUser()
      .then((currentUser) => {
        if (active) {
          setUser(currentUser);
        }
      })
      .catch(() => {
        if (active) {
          setUser(null);
        }
      })
      .finally(() => {
        window.clearTimeout(timer);
        if (active) {
          setAuthLoading(false);
        }
      });

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (!user) return undefined;
    async function loadStatus() {
      try { setStatus(await getServerStatus()); setApiError(false); }
      catch (error) { if (String(error.message).includes("Steam")) setUser(null); setApiError(true); }
    }
    loadStatus();
    const id = window.setInterval(loadStatus, 5000);
    return () => window.clearInterval(id);
  }, [user]);

  function changePage(page) {
    navigate(PAGE_ROUTES[page] ?? "/dashboard");
  }

  async function handleLogout() {
    try { await logout(); } catch {}
    setUser(null);
    navigate("/dashboard", { replace: true });
  }

  if (authLoading) return <div className="flex min-h-screen items-center justify-center bg-black/55 text-sm text-zinc-400 backdrop-blur-sm">Steam oturumu kontrol ediliyor...</div>;
  if (!user) return <Login reason={new URLSearchParams(window.location.search).get("login") ?? ""} />;

  return (
    <DashboardLayout activePage={activePage} onPageChange={changePage} user={user} onLogout={handleLogout}>
      <Routes>
        <Route path="/dashboard" element={<Dashboard status={status} apiError={apiError} />} />
        <Route path="/players" element={<Players />} />
        <Route path="/map" element={<Map />} />
        <Route
          path="/voice"
          element={
            <Suspense fallback={<div className="rounded-2xl border border-white/5 bg-[#0d1012] p-10 text-center text-xs font-bold text-zinc-600">Voice Chat yükleniyor...</div>}>
              <VoiceChat user={user} />
            </Suspense>
          }
        />
        <Route path="/inventory" element={<Inventory user={user} />} />
        <Route path="/games/roll" element={<Roll />} />
        <Route path="/games/crash" element={<Crash />} />
        <Route path="/account" element={<AccountManagement user={user} />} />
        <Route path="/management/economy" element={<Economy />} />
        <Route path="/games/blackjack" element={<Blackjack />} />
        <Route path="/games/crates" element={<PortalModule moduleId="game-crates" />} />
        <Route path="/shop/coins" element={<PortalModule moduleId="shop-coins" />} />
        <Route path="/shop/crates" element={<PortalModule moduleId="shop-crates" />} />
        <Route path="/shop/premium" element={<PortalModule moduleId="shop-premium" />} />
        <Route path="/shop/market" element={<PortalModule moduleId="shop-market" />} />
        <Route path="/dinosaurs/market" element={<PortalModule moduleId="dino-market" />} />
        <Route path="/dinosaurs/mutations" element={<PortalModule moduleId="mutations" />} />
        <Route path="/management/admins" element={<AccessManagement currentUser={user} />} />
        <Route path="/management/server" element={<Placeholder title="Sunucu Yönetimi" />} />
        <Route path="/management/logs" element={<AuditLogs />} />
        <Route path="/management/rcon" element={<Placeholder title="RCON Konsolu" />} />
        <Route path="/settings" element={<Placeholder title="Ayarlar" eyebrow="Sistem" />} />
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </DashboardLayout>
  );
}

export default function App() {
  return <BrowserRouter><AuthenticatedApp /></BrowserRouter>;
}
