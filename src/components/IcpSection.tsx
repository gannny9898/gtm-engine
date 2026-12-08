
import type { Status } from "../lib/status";
import type { IcpEdits, SavedIcp } from "../types/icp";
import IcpCard from "./IcpCard";
import StatusMessage from "./StatusMessage";

interface IcpSectionProps {
  icps: SavedIcp[];
  status: Status;
  canGenerate: boolean;
  onGenerate: () => void;
  onToggle: (icp: SavedIcp) => void;
  onSave: (icp: SavedIcp, edits: IcpEdits) => Promise<boolean>;
  onApprove: () => void;
}

function IcpSection({
  icps,
  status,
  canGenerate,
  onGenerate,
  onToggle,
  onSave,
  onApprove,
}: IcpSectionProps) {
  const isBusy = status.type === "loading";
  const selectedCount = icps.filter((icp) => icp.isSelected).length;
  const approvedIcps = icps.filter((icp) => icp.isApproved);

  return (
    <section className="workflow-section">
      <div className="section-header">
        <div>
          <h2>Generated ICP Hypotheses</h2>
          <p>Explore potential customer segments for your business.</p>
        </div>
        {canGenerate && (
          <button type="button" onClick={onGenerate} disabled={isBusy}>
            {icps.length > 0 ? "Regenerate ICPs" : "Generate ICPs"}
          </button>
        )}
      </div>

      <StatusMessage status={status} />

      {icps.length === 0 && !isBusy && (
        <p className="empty">
          {canGenerate
            ? "No ICPs yet. Click “Generate ICPs” to create hypotheses from your analysis."
            : "ICPs will appear here after your business has been analysed."}
        </p>
      )}

      <div className="card-grid">
        {icps.map((icp) => (
          <IcpCard
            key={icp.id}
            icp={icp}
            disabled={isBusy}
            onToggle={onToggle}
            onSave={onSave}
          />
        ))}
      </div>

      {icps.length > 0 && (
        <div className="approve-bar">
          <p>Selected ICPs: {selectedCount}</p>

          <button
            type="button"
            className="primary"
            onClick={onApprove}
            disabled={isBusy}
          >
            Approve Selected ICPs
          </button>
        </div>
      )}

      {/* Approved ICPs */}
      {approvedIcps.length > 0 && (
        <div className="approved-list">
          <h3>Approved ICPs</h3>
          <ul>
            {approvedIcps.map((icp) => (
              <li key={icp.id}>{icp.name}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

export default IcpSection;
