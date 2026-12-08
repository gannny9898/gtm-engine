
import { useState } from "react";
import type { IcpEdits, SavedIcp } from "../types/icp";
import DemoBadge from "./DemoBadge";
import IcpEditForm from "./IcpEditForm";

interface IcpCardProps {
  icp: SavedIcp;
  disabled: boolean;
  onToggle: (icp: SavedIcp) => void;
  onSave: (icp: SavedIcp, edits: IcpEdits) => Promise<boolean>;
}

function IcpCard({ icp, disabled, onToggle, onSave }: IcpCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSave(edits: IcpEdits) {
    setIsSaving(true);
    const saved = await onSave(icp, edits);
    setIsSaving(false);
    if (saved) setIsEditing(false);
  }

  const cardClass = [
    "card icp-card",
    icp.isSelected ? "selected" : "",
    icp.isApproved ? "approved" : "",
  ].join(" ");

  return (
    <div className={cardClass}>
      <div className="badges">
        {icp.isApproved && <span className="approved-badge">Approved</span>}
        {icp.isDemo && <DemoBadge />}
      </div>

      {isEditing ? (
        <IcpEditForm
          icp={icp}
          isSaving={isSaving}
          onSave={handleSave}
          onCancel={() => setIsEditing(false)}
        />
      ) : (
        <>
          <h3>{icp.name}</h3>
          <p>{icp.description}</p>

          <h4>Confidence: {icp.confidenceScore}%</h4>

          <p>
            <strong>Industry:</strong> {icp.industry.join(", ")}
          </p>

          <p>
            <strong>Company Size:</strong> {icp.companySize}
          </p>

          <p>
            <strong>Geography:</strong> {icp.geography.join(", ")}
          </p>

          <p>
            <strong>Budget Potential:</strong> {icp.budgetPotential}
          </p>

          <h4>Buyer Personas</h4>
          <ul>
            {icp.buyerPersonas.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>

          <h4>Pain Points</h4>
          <ul>
            {icp.painPoints.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>

          <h4>Buying Signals</h4>
          <ul>
            {icp.buyingSignals.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>

          <h4>Why this ICP?</h4>
          <p>{icp.reasoning}</p>

          <div className="button-row">
            <button
              type="button"
              className={icp.isSelected ? "" : "primary"}
              onClick={() => onToggle(icp)}
              disabled={disabled}
            >
              {icp.isSelected ? "Deselect ICP" : "Select ICP"}
            </button>
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              disabled={disabled}
            >
              Edit
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default IcpCard;
