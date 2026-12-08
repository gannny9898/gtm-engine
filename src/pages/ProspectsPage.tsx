
import ProspectTable from "../components/ProspectTable";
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

function ProspectsPage({ workspace, navigate }: PageProps) {
  const { activeBusiness, approvedIcps, prospects, prospectStatus } = workspace;
  const isBusy = prospectStatus.type === "loading";

  // Only show prospects that belong to an approved ICP.
  const visibleProspects = prospects.filter((prospect) =>
    approvedIcps.some((icp) => icp.id === prospect.matchedIcpId)
  );
  const hasDemo = visibleProspects.some((prospect) => prospect.isDemo);

  return (
    <div className="page">
      <PageHeader
        title="Prospect Explorer"
        description="Companies and decision-makers matching your approved ICPs."
        actions={
          approvedIcps.length > 0 && (
            <Button icon="refresh" onClick={workspace.refreshProspects} isLoading={isBusy}>
              {visibleProspects.length > 0 ? "Refresh prospects" : "Find prospects"}
            </Button>
          )
        }
      />

      <StatusMessage status={prospectStatus} />

      {!activeBusiness ? (
        <Card>
          <EmptyState
            icon="building"
            title="No business selected"
            description="Add a business and approve ICPs to discover prospects."
            action={<Button variant="primary" icon="plus" onClick={() => navigate("business")}>Add a business</Button>}
          />
        </Card>
      ) : approvedIcps.length === 0 ? (
        <Card>
          <EmptyState
            icon="target"
            title="Approve at least one ICP"
            description="Prospects are discovered for approved ICPs only."
            action={<Button variant="primary" icon="arrowRight" onClick={() => navigate("icps")}>Go to ICP Discovery</Button>}
          />
        </Card>
      ) : visibleProspects.length === 0 && !isBusy ? (
        <Card>
          <EmptyState
            icon="users"
            title="No prospects yet"
            description={`You have ${approvedIcps.length} approved ICP(s). Search for matching companies now.`}
            action={<Button variant="primary" icon="search" onClick={workspace.refreshProspects}>Find prospects</Button>}
          />
        </Card>
      ) : (
        <>
          {hasDemo && (
            <div className="callout callout-warning">
              <Icon name="flask" />
              <span>
                Rows marked <strong>Demo</strong> are sample prospects (fictional companies on
                example.com), not real leads. Connect Apollo or Clay to discover real prospects.
              </span>
            </div>
          )}
          <ProspectTable prospects={visibleProspects} icps={approvedIcps} />
        </>
      )}
    </div>
  );
}

export default ProspectsPage;
