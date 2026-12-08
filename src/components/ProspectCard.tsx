
import type { SavedProspect } from "../types/prospect";
import DemoBadge from "./DemoBadge";

interface ProspectCardProps {
  prospect: SavedProspect;
  icpName: string;
}

function ProspectCard({ prospect, icpName }: ProspectCardProps) {
  return (
    <div className="card prospect-card">
      <div className="badges">
        {prospect.isDemo && <DemoBadge label="Sample prospect" />}
      </div>

      <h3>{prospect.companyName}</h3>

      <p>{prospect.industry}</p>
      <p><strong>Website:</strong> {prospect.website || "Unknown"}</p>
      <p><strong>Employees:</strong> {prospect.employeeCount ?? "Unknown"}</p>
      <p><strong>Location:</strong> {prospect.location}</p>

      <hr />

      <h4>Decision Maker</h4>
      <p>{prospect.contactName}</p>
      <p>{prospect.jobTitle}</p>
      <p>{prospect.email ?? "Email unavailable"}</p>

      <h4>ICP Match Score</h4>
      <p className="match-score">{prospect.matchScore}%</p>
      <p className="muted">Matched ICP: {icpName}</p>

      <h4>Why this prospect matches</h4>
      <ul>
        {prospect.matchReason.map((reason) => (
          <li key={reason}>{reason}</li>
        ))}
      </ul>

      <p><strong>Source:</strong> {prospect.source}</p>
    </div>
  );
}

export default ProspectCard;
