
import { useState } from "react";
import type { FormEvent } from "react";
import { listToText, textToList } from "../lib/listText";
import type { IcpEdits, SavedIcp } from "../types/icp";
import Button from "./ui/Button";

interface IcpEditFormProps {
  icp: SavedIcp;
  isSaving: boolean;
  onSave: (edits: IcpEdits) => void;
  onCancel: () => void;
}

function IcpEditForm({ icp, isSaving, onSave, onCancel }: IcpEditFormProps) {
  // List fields are edited as text, one item per line.
  const [form, setForm] = useState({
    name: icp.name,
    description: icp.description,
    industry: listToText(icp.industry),
    companySize: icp.companySize,
    geography: listToText(icp.geography),
    buyerPersonas: listToText(icp.buyerPersonas),
    painPoints: listToText(icp.painPoints),
    buyingSignals: listToText(icp.buyingSignals),
    budgetPotential: icp.budgetPotential,
  });

  function updateField(field: keyof typeof form, value: string) {
    setForm((previous) => ({ ...previous, [field]: value }));
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    onSave({
      name: form.name.trim(),
      description: form.description.trim(),
      industry: textToList(form.industry),
      companySize: form.companySize.trim(),
      geography: textToList(form.geography),
      buyerPersonas: textToList(form.buyerPersonas),
      painPoints: textToList(form.painPoints),
      buyingSignals: textToList(form.buyingSignals),
      budgetPotential: form.budgetPotential.trim(),
    });
  }

  return (
    <form className="icp-edit-form" onSubmit={handleSubmit}>
      <div className="field">
        <label htmlFor={`${icp.id}-name`}>ICP Name *</label>
        <input
          id={`${icp.id}-name`}
          required
          value={form.name}
          onChange={(e) => updateField("name", e.target.value)}
        />
      </div>

      <div className="field">
        <label htmlFor={`${icp.id}-description`}>Description</label>
        <textarea
          id={`${icp.id}-description`}
          value={form.description}
          onChange={(e) => updateField("description", e.target.value)}
        />
      </div>

      <div className="field">
        <label htmlFor={`${icp.id}-industry`}>Industries (one per line)</label>
        <textarea
          id={`${icp.id}-industry`}
          value={form.industry}
          onChange={(e) => updateField("industry", e.target.value)}
        />
      </div>

      <div className="field">
        <label htmlFor={`${icp.id}-companySize`}>Company Size</label>
        <input
          id={`${icp.id}-companySize`}
          value={form.companySize}
          onChange={(e) => updateField("companySize", e.target.value)}
          placeholder="e.g. 50–200 employees"
        />
      </div>

      <div className="field">
        <label htmlFor={`${icp.id}-geography`}>Geography (one per line)</label>
        <textarea
          id={`${icp.id}-geography`}
          value={form.geography}
          onChange={(e) => updateField("geography", e.target.value)}
        />
      </div>

      <div className="field">
        <label htmlFor={`${icp.id}-buyerPersonas`}>Buyer Personas (one per line)</label>
        <textarea
          id={`${icp.id}-buyerPersonas`}
          value={form.buyerPersonas}
          onChange={(e) => updateField("buyerPersonas", e.target.value)}
        />
      </div>

      <div className="field">
        <label htmlFor={`${icp.id}-painPoints`}>Pain Points (one per line)</label>
        <textarea
          id={`${icp.id}-painPoints`}
          value={form.painPoints}
          onChange={(e) => updateField("painPoints", e.target.value)}
        />
      </div>

      <div className="field">
        <label htmlFor={`${icp.id}-buyingSignals`}>Buying Signals (one per line)</label>
        <textarea
          id={`${icp.id}-buyingSignals`}
          value={form.buyingSignals}
          onChange={(e) => updateField("buyingSignals", e.target.value)}
        />
      </div>

      <div className="field">
        <label htmlFor={`${icp.id}-budgetPotential`}>Budget Potential</label>
        <input
          id={`${icp.id}-budgetPotential`}
          value={form.budgetPotential}
          onChange={(e) => updateField("budgetPotential", e.target.value)}
        />
      </div>

      <div className="form-actions">
        <Button type="submit" variant="primary" size="sm" icon="check" isLoading={isSaving}>
          {isSaving ? "Saving..." : "Save changes"}
        </Button>
        <Button size="sm" variant="ghost" onClick={onCancel} disabled={isSaving}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

export default IcpEditForm;
