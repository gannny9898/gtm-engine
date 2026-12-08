
import { useEffect, useRef, useState } from "react";
import "./App.css";
import AnalysisView from "./components/AnalysisView";
import BusinessForm from "./components/BusinessForm";
import BusinessList from "./components/BusinessList";
import BusinessSummary from "./components/BusinessSummary";
import IcpSection from "./components/IcpSection";
import ProspectSection from "./components/ProspectSection";
import StatusMessage from "./components/StatusMessage";
import { errorStatus, idle } from "./lib/status";
import type { Status } from "./lib/status";
import { analyzeBusiness, getLatestAnalysis } from "./services/analysisService";
import { ensureSignedIn } from "./services/authService";
import { createBusiness, listBusinesses } from "./services/businessService";
import {
  approveSelectedIcps,
  generateIcps,
  listIcps,
  setIcpSelected,
  updateIcpDetails,
} from "./services/icpService";
import { discoverProspects, listProspects } from "./services/prospectService";
import type { SavedAnalysis } from "./types/analysis";
import type { Business, BusinessInput } from "./types/business";
import type { IcpEdits, SavedIcp } from "./types/icp";
import type { SavedProspect } from "./types/prospect";

// The open business is kept in the URL (?business=<id>) so a refresh
// reopens the same workflow.
function getBusinessIdFromUrl(): string | null {
  return new URLSearchParams(window.location.search).get("business");
}

function setBusinessIdInUrl(businessId: string | null) {
  const url = new URL(window.location.href);
  if (businessId) {
    url.searchParams.set("business", businessId);
  } else {
    url.searchParams.delete("business");
  }
  window.history.replaceState(null, "", url);
}

function App() {
  const [appStatus, setAppStatus] = useState<Status>({
    type: "loading",
    message: "Connecting to Supabase...",
  });

  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [activeBusiness, setActiveBusiness] = useState<Business | null>(null);
  const [analysis, setAnalysis] = useState<SavedAnalysis | null>(null);
  const [icps, setIcps] = useState<SavedIcp[]>([]);
  const [prospects, setProspects] = useState<SavedProspect[]>([]);

  const [businessStatus, setBusinessStatus] = useState<Status>(idle);
  const [icpStatus, setIcpStatus] = useState<Status>(idle);
  const [prospectStatus, setProspectStatus] = useState<Status>(idle);

  // Remembers which business is open, so slow responses for a business
  // the user has already left are ignored.
  const activeBusinessIdRef = useRef<string | null>(null);

  const approvedIcps = icps.filter((icp) => icp.isApproved);

  // On first load: sign in, load saved businesses, reopen the one in the URL.
  useEffect(() => {
    let cancelled = false;

    async function start() {
      try {
        await ensureSignedIn();
        const savedBusinesses = await listBusinesses();
        if (cancelled) return;

        setBusinesses(savedBusinesses);
        setAppStatus(idle);

        const businessFromUrl = savedBusinesses.find(
          (business) => business.id === getBusinessIdFromUrl()
        );
        if (businessFromUrl) {
          await openBusiness(businessFromUrl);
        } else {
          setBusinessIdInUrl(null);
        }
      } catch (error) {
        if (!cancelled) setAppStatus(errorStatus(error));
      }
    }

    start();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on mount
  }, []);

  function switchToBusiness(business: Business | null) {
    activeBusinessIdRef.current = business?.id ?? null;
    setActiveBusiness(business);
    setBusinessIdInUrl(business?.id ?? null);
    setAnalysis(null);
    setIcps([]);
    setProspects([]);
    setBusinessStatus(idle);
    setIcpStatus(idle);
    setProspectStatus(idle);
  }

  function isStillActive(businessId: string) {
    return activeBusinessIdRef.current === businessId;
  }

  // Load everything saved for a business.
  async function openBusiness(business: Business) {
    switchToBusiness(business);
    setBusinessStatus({ type: "loading", message: "Loading saved analysis, ICPs and prospects..." });

    try {
      const [savedAnalysis, savedIcps, savedProspects] = await Promise.all([
        getLatestAnalysis(business.id),
        listIcps(business.id),
        listProspects(business.id),
      ]);
      if (!isStillActive(business.id)) return;

      setAnalysis(savedAnalysis);
      setIcps(savedIcps);
      setProspects(savedProspects);
      setBusinessStatus(idle);
    } catch (error) {
      if (isStillActive(business.id)) setBusinessStatus(errorStatus(error));
    }
  }

  // ---------- 1. Business ----------
  async function handleCreateBusiness(input: BusinessInput) {
    setBusinessStatus({ type: "loading", message: "Saving your business..." });

    let business: Business;
    try {
      business = await createBusiness(input);
    } catch (error) {
      setBusinessStatus(errorStatus(error));
      return;
    }

    setBusinesses((previous) => [business, ...previous]);
    switchToBusiness(business);

    const savedAnalysis = await runAnalysis(business);
    if (savedAnalysis) {
      await runIcpGeneration(business, savedAnalysis);
    }
  }

  // ---------- 2. Analysis ----------
  async function runAnalysis(business: Business): Promise<SavedAnalysis | null> {
    setBusinessStatus({ type: "loading", message: "AI is analysing your business..." });

    try {
      const savedAnalysis = await analyzeBusiness(business);
      if (!isStillActive(business.id)) return null;

      setAnalysis(savedAnalysis);
      setBusinessStatus({
        type: "success",
        message: savedAnalysis.isDemo
          ? "Business saved. The AI service is unavailable, so a demo analysis is shown."
          : "Business saved and AI analysis completed!",
      });
      return savedAnalysis;
    } catch (error) {
      if (isStillActive(business.id)) setBusinessStatus(errorStatus(error));
      return null;
    }
  }

  function handleReanalyze() {
    if (activeBusiness) runAnalysis(activeBusiness);
  }

  // ---------- 3. ICPs ----------
  async function runIcpGeneration(business: Business, savedAnalysis: SavedAnalysis) {
    setIcpStatus({ type: "loading", message: "Generating ICP hypotheses..." });

    try {
      const newIcps = await generateIcps(business, savedAnalysis);
      if (!isStillActive(business.id)) return;

      setIcps(newIcps);
      setProspects([]); // old prospects were deleted with the old ICPs
      setProspectStatus(idle);
      setIcpStatus({
        type: "success",
        message: `${newIcps.length} ICP hypotheses generated. Select the ones you want to target.`,
      });
    } catch (error) {
      if (isStillActive(business.id)) setIcpStatus(errorStatus(error));
    }
  }

  function handleGenerateIcps() {
    if (!activeBusiness || !analysis) return;

    if (
      icps.length > 0 &&
      !window.confirm("Regenerating replaces your current ICPs, approvals and prospects. Continue?")
    ) {
      return;
    }

    runIcpGeneration(activeBusiness, analysis);
  }

  // Select or deselect an ICP
  async function handleToggleIcp(icp: SavedIcp) {
    const isSelected = !icp.isSelected;

    try {
      await setIcpSelected(icp.id, isSelected);
      setIcps((previous) =>
        previous.map((item) =>
          item.id === icp.id
            ? { ...item, isSelected, isApproved: isSelected ? item.isApproved : false }
            : item
        )
      );
      setIcpStatus(idle);
    } catch (error) {
      setIcpStatus(errorStatus(error));
    }
  }

  async function handleSaveIcp(icp: SavedIcp, edits: IcpEdits): Promise<boolean> {
    try {
      await updateIcpDetails(icp.id, edits);
      setIcps((previous) =>
        previous.map((item) => (item.id === icp.id ? { ...item, ...edits } : item))
      );
      setIcpStatus({ type: "success", message: `“${edits.name}” updated.` });
      return true;
    } catch (error) {
      setIcpStatus(errorStatus(error));
      return false;
    }
  }

  // Approve selected ICPs, then find prospects for newly approved ones.
  async function handleApproveIcps() {
    if (!activeBusiness) return;

    if (!icps.some((icp) => icp.isSelected)) {
      setIcpStatus({ type: "error", message: "Please select at least one ICP." });
      return;
    }

    setIcpStatus({ type: "loading", message: "Approving ICPs..." });

    try {
      const updatedIcps = await approveSelectedIcps(activeBusiness.id);
      setIcps(updatedIcps);
      setIcpStatus({ type: "success", message: "Your ICPs have been approved!" });

      const icpsWithoutProspects = updatedIcps.filter(
        (icp) =>
          icp.isApproved &&
          !prospects.some((prospect) => prospect.matchedIcpId === icp.id)
      );
      if (icpsWithoutProspects.length > 0) {
        await runProspectDiscovery(activeBusiness, icpsWithoutProspects);
      }
    } catch (error) {
      setIcpStatus(errorStatus(error));
    }
  }

  // ---------- 4. Prospects ----------
  async function runProspectDiscovery(business: Business, targetIcps: SavedIcp[]) {
    setProspectStatus({ type: "loading", message: "Finding prospects for your approved ICPs..." });

    try {
      const savedProspects = await discoverProspects(business.id, targetIcps);
      if (!isStillActive(business.id)) return;

      setProspects(savedProspects);
      setProspectStatus({
        type: "success",
        message: `Prospects updated for ${targetIcps.length} ICP(s).`,
      });
    } catch (error) {
      if (isStillActive(business.id)) setProspectStatus(errorStatus(error));
    }
  }

  function handleRefreshProspects() {
    if (activeBusiness && approvedIcps.length > 0) {
      runProspectDiscovery(activeBusiness, approvedIcps);
    }
  }

  const isBusinessBusy = businessStatus.type === "loading";

  return (
    <div className="app">
      <header className="app-header">
        <h1>GTM Engine</h1>
        <p>Discover your ideal customers using AI.</p>
      </header>

      {appStatus.type !== "idle" ? (
        <StatusMessage status={appStatus} />
      ) : (
        <div className="layout">
          <aside>
            <BusinessList
              businesses={businesses}
              activeBusinessId={activeBusiness?.id ?? null}
              onSelect={openBusiness}
              onNew={() => switchToBusiness(null)}
            />
          </aside>

          <main>
            {/* Business Information */}
            {activeBusiness ? (
              <BusinessSummary
                business={activeBusiness}
                isBusy={isBusinessBusy}
                onReanalyze={handleReanalyze}
              />
            ) : (
              <BusinessForm
                isSubmitting={isBusinessBusy}
                onSubmit={handleCreateBusiness}
              />
            )}

            <StatusMessage status={businessStatus} />

            {/* AI Business Analysis */}
            {analysis && <AnalysisView savedAnalysis={analysis} />}

            {/* ICP Generation, Selection and Approval */}
            <IcpSection
              icps={icps}
              status={icpStatus}
              canGenerate={Boolean(activeBusiness && analysis)}
              onGenerate={handleGenerateIcps}
              onToggle={handleToggleIcp}
              onSave={handleSaveIcp}
              onApprove={handleApproveIcps}
            />

            {/* Prospect Discovery */}
            <ProspectSection
              prospects={prospects}
              approvedIcps={approvedIcps}
              status={prospectStatus}
              onDiscover={handleRefreshProspects}
            />
          </main>
        </div>
      )}
    </div>
  );
}

export default App;
