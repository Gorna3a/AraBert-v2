import { useCallback, useEffect, useState } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { WifiOff } from "lucide-react";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import StatusBadge from "./components/StatusBadge";
import Dashboard from "./pages/Dashboard";
import Playground from "./pages/Playground";
import Models from "./pages/Models";
import About from "./pages/About";
import { checkBackendStatus } from "./services/api";
import { BACKEND_CHANGE_EVENT, getBackendUrl, syncBackendUrlFromQuery } from "./utils/backendConfig";

function AppLayout() {
  const [backendOnline, setBackendOnline] = useState(false);
  const [checking, setChecking] = useState(true);
  const [device, setDevice] = useState<string | null>(null);
  const [activeUrl, setActiveUrl] = useState(() => {
    syncBackendUrlFromQuery();
    return getBackendUrl();
  });

  const check = useCallback(async () => {
    setActiveUrl(getBackendUrl());
    const { online, info } = await checkBackendStatus();
    setBackendOnline(online);
    setDevice(info?.device ?? null);
    setChecking(false);
  }, []);

  useEffect(() => {
    let active = true;
    const runCheck = async () => {
      if (!active) return;
      await check();
    };
    void runCheck();
    const interval = window.setInterval(() => {
      void runCheck();
    }, 10000);

    const handleUrlChange = () => {
      setChecking(true);
      void runCheck();
    };
    window.addEventListener(BACKEND_CHANGE_EVENT, handleUrlChange);

    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener(BACKEND_CHANGE_EVENT, handleUrlChange);
    };
  }, [check]);

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-area">
        <Header />
        <div className="content-area">
          <div className="content-status">
            <StatusBadge
              online={backendOnline}
              checking={checking}
              device={device}
              onRefresh={() => {
                setChecking(true);
                void check();
              }}
            />
          </div>

          {!checking && !backendOnline && (
            <div className="notice offline-banner" role="status">
              <WifiOff size={16} />
              <div>
                <strong>Colab / API backend is currently offline</strong> ({activeUrl}). Start the
                Colab notebook or local FastAPI server and update the URL via{" "}
                <strong>Backend URL</strong> above.
              </div>
            </div>
          )}

          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/playground" element={<Playground />} />
            <Route path="/models" element={<Models />} />
            <Route path="/about" element={<About />} />
            <Route path="*" element={<Dashboard />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppLayout />
    </BrowserRouter>
  );
}
