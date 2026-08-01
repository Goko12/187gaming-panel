import { useEffect, useState } from "react";
import DashboardLayout from "./layouts/DashboardLayout";
import Dashboard from "./pages/Dashboard";
import Players from "./pages/Players";
import { getServerStatus } from "./services/api";

export default function App() {
  const [activePage, setActivePage] = useState("dashboard");
  const [status, setStatus] = useState(null);
  const [apiError, setApiError] = useState(false);

  useEffect(() => {
    async function loadStatus() {
      try {
        const data = await getServerStatus();

        setStatus(data);
        setApiError(false);
      } catch (error) {
        console.error("Sunucu durumu alınamadı:", error);
        setApiError(true);
      }
    }

    loadStatus();

    const intervalId = setInterval(loadStatus, 5000);

    return () => clearInterval(intervalId);
  }, []);

  function renderPage() {
    if (activePage === "players") {
      return <Players />;
    }

    return (
      <Dashboard
        status={status}
        apiError={apiError}
      />
    );
  }

  return (
    <DashboardLayout
      activePage={activePage}
      onPageChange={setActivePage}
    >
      {renderPage()}
    </DashboardLayout>
  );
}