
import AnalysisView from "../components/AnalysisView";
import BusinessForm from "../components/BusinessForm";
import BusinessList from "../components/BusinessList";
import BusinessSummary from "../components/BusinessSummary";
import StatusMessage from "../components/StatusMessage";
import Button from "../components/ui/Button";
import Icon from "../components/ui/Icon";
import PageHeader from "../components/ui/PageHeader";
import type { GtmWorkspace } from "../hooks/useGtmWorkspace";
import type { Route } from "../hooks/useHashRoute";

interface PageProps {
  workspace: GtmWorkspace;
  navigate: (route: Route) => void;
}

function BusinessPage({ workspace, navigate }: PageProps) {
  const { activeBusiness, analysis, icps, businesses, businessStatus, icpStatus } = workspace;
  const isBusy = businessStatus.type === "loading";

  return (
    <div className="page">
      <PageHeader
        title="Business Intelligence"
        description={
          activeBusiness
            ? "Your business profile and the AI analysis of its market."
            : "Tell us about your business. We'll analyse it and propose ideal customer profiles."
        }
        actions={
          activeBusiness && (
            <Button icon="plus" onClick={workspace.startNewBusiness}>
              New business
            </Button>
          )
        }
      />

      <div className="split-layout">
        <div className="stack">
          {activeBusiness ? (
            <BusinessSummary business={activeBusiness} isBusy={isBusy} onReanalyze={workspace.reanalyze} />
          ) : (
            <BusinessForm isSubmitting={isBusy} onSubmit={workspace.createBusiness} />
          )}

          <StatusMessage status={businessStatus} />
          <StatusMessage status={icpStatus.type === "loading" ? icpStatus : { type: "idle" }} />

          {analysis && <AnalysisView savedAnalysis={analysis} />}

          {analysis && icps.length > 0 && (
            <div className="next-step">
              <span className="card-icon">
                <Icon name="target" />
              </span>
              <div>
                <p className="next-step-title">{icps.length} ICP hypotheses are ready</p>
                <p className="text-muted">Review, edit and approve the segments you want to target.</p>
              </div>
              <Button variant="primary" icon="arrowRight" onClick={() => navigate("icps")}>
                Review ICPs
              </Button>
            </div>
          )}
        </div>

        <aside className="stack">
          <BusinessList
            businesses={businesses}
            activeBusinessId={activeBusiness?.id ?? null}
            onSelect={(business) => workspace.openBusinessById(business.id)}
          />
        </aside>
      </div>
    </div>
  );
}

export default BusinessPage;
