
import IcpCard from "../components/IcpCard";
import StatusMessage from "../components/StatusMessage";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import EmptyState from "../components/ui/EmptyState";
import Icon from "../components/ui/Icon";
import PageHeader from "../components/ui/PageHeader";
import type { GtmWorkspace } from "../hooks/useGtmWorkspace";
import type { Route } from "../hooks/useHashRoute";

interface PageProps {
  workspace: GtmWorkspace;
  navigate: (route: Route) => void;
}

function IcpPage({ workspace, navigate }: PageProps) {
  const { activeBusiness, analysis, icps, approvedIcps, icpStatus, prospectStatus } = workspace;
  const isBusy = icpStatus.type === "loading";
  const selectedCount = icps.filter((icp) => icp.isSelected).length;
  const hasDemo = icps.some((icp) => icp.isDemo);
  const canGenerate = Boolean(activeBusiness && analysis);

  return (
    <div className="page">
      <PageHeader
        title="ICP Discovery"
        description="Ideal Customer Profile hypotheses generated from your business analysis."
        actions={
          canGenerate && (
            <Button icon={icps.length > 0 ? "refresh" : "sparkles"} onClick={workspace.generateIcps} disabled={isBusy}>
              {icps.length > 0 ? "Regenerate ICPs" : "Generate ICPs"}
            </Button>
          )
        }
      />

      <StatusMessage status={icpStatus} />
      <StatusMessage status={prospectStatus} />

      {!activeBusiness ? (
        <Card>
          <EmptyState
            icon="building"
            title="No business selected"
            description="Add a business first. ICPs are generated from its analysis."
            action={<Button variant="primary" icon="plus" onClick={() => navigate("business")}>Add a business</Button>}
          />
        </Card>
      ) : !analysis ? (
        <Card>
          <EmptyState
            icon="sparkles"
            title="This business hasn't been analysed yet"
            description="Run the business analysis to generate ICP hypotheses."
            action={<Button variant="primary" onClick={() => navigate("business")}>Go to Business Intelligence</Button>}
          />
        </Card>
      ) : icps.length === 0 && !isBusy ? (
        <Card>
          <EmptyState
            icon="target"
            title="No ICPs yet"
            description="Generate hypotheses from your analysis, then select the segments you want to target."
            action={<Button variant="primary" icon="sparkles" onClick={workspace.generateIcps}>Generate ICPs</Button>}
          />
        </Card>
      ) : (
        <>
          {hasDemo && (
            <div className="callout callout-warning">
              <Icon name="flask" />
              <span>
                ICPs marked <strong>Demo</strong> were built only from your inputs because the AI service
                was unavailable. They are not market research and have no fit score. ICPs marked{" "}
                <strong>AI generated</strong> are model hypotheses. Neither is verified until you approve it.
              </span>
            </div>
          )}

          <div className="action-bar">
            <div className="action-bar-text">
              <span><strong>{selectedCount}</strong> selected</span>
              <span className="divider" aria-hidden="true" />
              <span><strong>{approvedIcps.length}</strong> approved</span>
            </div>
            <div className="action-bar-buttons">
              {approvedIcps.length > 0 && (
                <Button size="sm" variant="ghost" icon="users" onClick={() => navigate("prospects")}>
                  View prospects
                </Button>
              )}
              <Button size="sm" variant="primary" icon="checkCircle" onClick={workspace.approveIcps} disabled={isBusy}>
                Approve Selected ICPs
              </Button>
            </div>
          </div>

          <div className="icp-grid">
            {icps.map((icp) => (
              <IcpCard
                key={icp.id}
                icp={icp}
                disabled={isBusy}
                onToggle={workspace.toggleIcp}
                onSave={workspace.saveIcp}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default IcpPage;
