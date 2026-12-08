
import type { Status } from "../lib/status";
import type { SavedIcp } from "../types/icp";
import type { SavedProspect } from "../types/prospect";
import ProspectCard from "./ProspectCard";
import StatusMessage from "./StatusMessage";

interface ProspectSectionProps {
  prospects: SavedProspect[];
  approvedIcps: SavedIcp[];
  status: Status;
  onDiscover: () => void;
}

function ProspectSection({
  prospects,
  approvedIcps,
  status,
  onDiscover,
}: ProspectSectionProps) {
  const isBusy = status.type === "loading";

  // Only show prospects that belong to an approved ICP.
  const icpNames = new Map(approvedIcps.map((icp) => [icp.id, icp.name]));
  const visibleProspects = prospects.filter((prospect) =>
    icpNames.has(prospect.matchedIcpId)
  );
  const hasDemoProspects = visibleProspects.some((prospect) => prospect.isDemo);

  return (
    <section className="workflow-section">
      <div className="section-header">
        <div>
          <h2>Prospect Discovery</h2>
          <p>Discover companies and decision-makers matching your ICPs.</p>
        </div>
        {approvedIcps.length > 0 && (
          <button type="button" onClick={onDiscover} disabled={isBusy}>
            {visibleProspects.length > 0 ? "Refresh prospects" : "Find prospects"}
          </button>
        )}
      </div>

      <StatusMessage status={status} />

      {hasDemoProspects && (
        <p className="notice">
          These are sample prospects (demo data), not real companies. Connect
          Apollo or Clay to discover real prospects.
        </p>
      )}

      {approvedIcps.length === 0 && (
        <p className="empty">Approve at least one ICP to discover prospects.</p>
      )}

      {approvedIcps.length > 0 && visibleProspects.length === 0 && !isBusy && (
        <p className="empty">No prospects yet for your approved ICPs.</p>
      )}

      <div className="card-grid">
        {visibleProspects.map((prospect) => (
          <ProspectCard
            key={prospect.id}
            prospect={prospect}
            icpName={icpNames.get(prospect.matchedIcpId) ?? ""}
          />
        ))}
      </div>
    </section>
  );
}

export default ProspectSection;
