
import { useState } from "react";
import "./App.css";
import Sidebar from "./components/layout/Sidebar";
import Topbar from "./components/layout/Topbar";
import StatusMessage from "./components/StatusMessage";
import Button from "./components/ui/Button";
import { useGtmWorkspace } from "./hooks/useGtmWorkspace";
import { useHashRoute } from "./hooks/useHashRoute";
import type { Route } from "./hooks/useHashRoute";
import { getWorkspaceName } from "./lib/preferences";
import BusinessPage from "./pages/BusinessPage";
import DashboardPage from "./pages/DashboardPage";
import IcpPage from "./pages/IcpPage";
import ProspectsPage from "./pages/ProspectsPage";
import SettingsPage from "./pages/SettingsPage";

const pageTitles: Record<Route, string> = {
  dashboard: "Dashboard",
  business: "Business Intelligence",
  icps: "ICP Discovery",
  prospects: "Prospect Explorer",
  settings: "Settings",
};

function App() {
  const workspace = useGtmWorkspace();
  const { route, navigate } = useHashRoute();
  const [workspaceName, setWorkspaceName] = useState(getWorkspaceName);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // First load: connecting, or a setup problem (e.g. anonymous sign-in disabled).
  if (workspace.appStatus.type !== "idle") {
    return (
      <div className="boot-screen">
        <span className="brand-mark brand-mark-lg">G</span>
        <h1>GTM Engine</h1>
        <StatusMessage status={workspace.appStatus} />
        {workspace.appStatus.type === "error" && (
          <Button icon="refresh" onClick={() => window.location.reload()}>
            Try again
          </Button>
        )}
      </div>
    );
  }

  const visibleProspectCount = workspace.prospects.filter((prospect) =>
    workspace.approvedIcps.some((icp) => icp.id === prospect.matchedIcpId)
  ).length;

  function startNewBusiness() {
    workspace.startNewBusiness();
    navigate("business");
  }

  return (
    <div className="app-shell">
      <Sidebar
        route={route}
        workspaceName={workspaceName}
        isAnonymous={workspace.user?.is_anonymous ?? true}
        icpCount={workspace.icps.length}
        prospectCount={visibleProspectCount}
        isOpen={isMenuOpen}
        onNavigate={navigate}
        onClose={() => setIsMenuOpen(false)}
      />

      <div className="app-main">
        <Topbar
          pageTitle={pageTitles[route]}
          businesses={workspace.businesses}
          activeBusinessId={workspace.activeBusiness?.id ?? null}
          onOpenMenu={() => setIsMenuOpen(true)}
          onSelectBusiness={workspace.openBusinessById}
          onNewBusiness={startNewBusiness}
        />

        <main className="app-content">
          {route === "dashboard" && <DashboardPage workspace={workspace} navigate={navigate} />}
          {route === "business" && <BusinessPage workspace={workspace} navigate={navigate} />}
          {route === "icps" && <IcpPage workspace={workspace} navigate={navigate} />}
          {route === "prospects" && <ProspectsPage workspace={workspace} navigate={navigate} />}
          {route === "settings" && (
            <SettingsPage
              workspace={workspace}
              workspaceName={workspaceName}
              onWorkspaceNameChange={setWorkspaceName}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
