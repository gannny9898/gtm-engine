
import { useEffect, useState } from "react";
import DemoBadge from "../components/DemoBadge";
import StatusMessage from "../components/StatusMessage";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import EmptyState from "../components/ui/EmptyState";
import Icon from "../components/ui/Icon";
import type { IconName } from "../components/ui/Icon";
import PageHeader from "../components/ui/PageHeader";
import StatCard from "../components/ui/StatCard";
import type { GtmWorkspace } from "../hooks/useGtmWorkspace";
import type { Route } from "../hooks/useHashRoute";
import { timeAgo } from "../lib/format";
import { errorStatus, idle } from "../lib/status";
import type { Status } from "../lib/status";
import { getRecentActivity, getWorkspaceStats } from "../services/dashboardService";
import type { ActivityItem, ActivityType, WorkspaceStats } from "../services/dashboardService";

interface PageProps {
  workspace: GtmWorkspace;
  navigate: (route: Route) => void;
}

const activityIcons: Record<ActivityType, IconName> = {
  business: "building",
  analysis: "sparkles",
  icps: "target",
  approval: "checkCircle",
  prospects: "users",
};

const activityRoutes: Record<ActivityType, Route> = {
  business: "business",
  analysis: "business",
  icps: "icps",
  approval: "icps",
  prospects: "prospects",
};

function DashboardPage({ workspace, navigate }: PageProps) {
  const { businesses, activeBusiness, analysis, icps, approvedIcps, prospects } = workspace;

  const [stats, setStats] = useState<WorkspaceStats | null>(null);
  const [activity, setActivity] = useState<ActivityItem[] | null>(null);
  const [status, setStatus] = useState<Status>(idle);

  // Reload whenever the workspace data changes.
  const dataVersion = [businesses.length, icps.length, approvedIcps.length, prospects.length, analysis?.id].join("|");

  useEffect(() => {
    let cancelled = false;
    const names = new Map(businesses.map((business) => [business.id, business.businessName]));

    Promise.all([getWorkspaceStats(), getRecentActivity(names)])
      .then(([newStats, newActivity]) => {
        if (cancelled) return;
        setStats(newStats);
        setActivity(newActivity);
        setStatus(idle);
      })
      .catch((error) => {
        if (!cancelled) setStatus(errorStatus(error));
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- dataVersion summarises the deps
  }, [dataVersion]);

  function openActivity(item: ActivityItem) {
    if (item.businessId !== activeBusiness?.id) workspace.openBusinessById(item.businessId);
    navigate(activityRoutes[item.type]);
  }

  const visibleProspects = prospects.filter((prospect) =>
    approvedIcps.some((icp) => icp.id === prospect.matchedIcpId)
  );

  const pipeline: { label: string; detail: string; done: boolean; route: Route }[] = activeBusiness
    ? [
        { label: "Business profile", detail: "Saved", done: true, route: "business" },
        {
          label: "Business analysis",
          detail: analysis ? (analysis.isDemo ? "Demo analysis" : "AI analysis") : "Not run yet",
          done: Boolean(analysis),
          route: "business",
        },
        {
          label: "ICP hypotheses",
          detail: icps.length > 0 ? `${icps.length} generated` : "None yet",
          done: icps.length > 0,
          route: "icps",
        },
        {
          label: "Approved ICPs",
          detail: approvedIcps.length > 0 ? `${approvedIcps.length} approved` : "None approved",
          done: approvedIcps.length > 0,
          route: "icps",
        },
        {
          label: "Prospects",
          detail: visibleProspects.length > 0 ? `${visibleProspects.length} discovered` : "None yet",
          done: visibleProspects.length > 0,
          route: "prospects",
        },
      ]
    : [];

  const isEmptyWorkspace = stats !== null && stats.businesses === 0;

  return (
    <div className="page">
      <PageHeader
        title="Dashboard"
        description="An overview of your go-to-market workspace."
        actions={
          <Button variant="primary" icon="plus" onClick={() => { workspace.startNewBusiness(); navigate("business"); }}>
            New analysis
          </Button>
        }
      />

      <StatusMessage status={status} />

      <div className="stat-grid">
        <StatCard label="Total businesses" icon="building" value={stats?.businesses ?? null} />
        <StatCard label="Generated ICPs" icon="target" value={stats?.icps ?? null} />
        <StatCard label="Approved ICPs" icon="checkCircle" value={stats?.approvedIcps ?? null} />
        <StatCard
          label="Discovered prospects"
          icon="users"
          value={stats?.prospects ?? null}
          hint={stats && stats.demoProspects > 0 ? `${stats.demoProspects} are demo data` : undefined}
        />
      </div>

      {isEmptyWorkspace ? (
        <Card>
          <EmptyState
            icon="sparkles"
            title="Welcome to GTM Engine"
            description="Describe your business to get an AI analysis, ICP hypotheses and matching prospects."
            action={
              <Button variant="primary" icon="arrowRight" onClick={() => { workspace.startNewBusiness(); navigate("business"); }}>
                Analyse your first business
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="dashboard-grid">
          <Card
            icon="trending"
            title="Current pipeline"
            description={activeBusiness ? activeBusiness.businessName : "No business selected"}
            className="dashboard-pipeline"
          >
            {activeBusiness ? (
              <ol className="pipeline">
                {pipeline.map((step, index) => (
                  <li key={step.label}>
                    <button type="button" className="pipeline-step" onClick={() => navigate(step.route)}>
                      <span className={step.done ? "step-dot done" : "step-dot"}>
                        {step.done ? <Icon name="check" size={12} /> : index + 1}
                      </span>
                      <span className="pipeline-text">
                        <span className="pipeline-label">{step.label}</span>
                        <span className="text-muted">{step.detail}</span>
                      </span>
                      <Icon name="chevronRight" className="pipeline-arrow" />
                    </button>
                  </li>
                ))}
              </ol>
            ) : (
              <EmptyState icon="building" title="Select a business" description="Use the switcher at the top to open one." />
            )}
          </Card>

          <Card icon="sparkles" title="Quick actions" className="dashboard-actions">
            <div className="quick-actions">
              <button type="button" className="quick-action" onClick={() => { workspace.startNewBusiness(); navigate("business"); }}>
                <Icon name="plus" />
                <span>Analyse a new business</span>
              </button>
              <button type="button" className="quick-action" onClick={() => navigate("icps")} disabled={!activeBusiness}>
                <Icon name="target" />
                <span>Review ICP hypotheses</span>
              </button>
              <button type="button" className="quick-action" onClick={() => navigate("prospects")} disabled={!activeBusiness}>
                <Icon name="users" />
                <span>Explore prospects</span>
              </button>
              <button type="button" className="quick-action" onClick={() => navigate("settings")}>
                <Icon name="settings" />
                <span>Workspace settings</span>
              </button>
            </div>
          </Card>

          <Card icon="clock" title="Recent activity" className="dashboard-activity">
            {activity === null ? (
              <p className="text-muted">Loading activity…</p>
            ) : activity.length === 0 ? (
              <EmptyState icon="clock" title="No activity yet" description="Actions you take will appear here." />
            ) : (
              <ul className="activity-list">
                {activity.map((item) => (
                  <li key={item.id}>
                    <button type="button" className="activity-item" onClick={() => openActivity(item)}>
                      <span className={`activity-icon activity-${item.type}`}>
                        <Icon name={activityIcons[item.type]} />
                      </span>
                      <span className="activity-text">
                        <span className="activity-title">
                          {item.title}
                          {item.isDemo && <DemoBadge label="Demo" />}
                        </span>
                        <span className="text-muted">{item.detail}</span>
                      </span>
                      <time className="activity-time" dateTime={item.timestamp}>
                        {timeAgo(item.timestamp)}
                      </time>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}

export default DashboardPage;
