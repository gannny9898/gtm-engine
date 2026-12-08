
import { useState } from "react";
import type { FormEvent } from "react";
import { listToText, textToList } from "../lib/listText";
import type { IcpEdits, SavedIcp } from "../types/icp";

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
      <label>ICP Name *</label>
      <input
        required
        value={form.name}
        onChange={(e) => updateField("name", e.target.value)}
      />

      <label>Description</label>
      <textarea
        value={form.description}
        onChange={(e) => updateField("description", e.target.value)}
      />

      <label>Industries (one per line)</label>
      <textarea
        value={form.industry}
        onChange={(e) => updateField("industry", e.target.value)}
      />

      <label>Company Size</label>
      <input
        value={form.companySize}
        onChange={(e) => updateField("companySize", e.target.value)}
        placeholder="e.g. 50–200 employees"
      />

      <label>Geography (one per line)</label>
      <textarea
        value={form.geography}
        onChange={(e) => updateField("geography", e.target.value)}
      />

      <label>Buyer Personas (one per line)</label>
      <textarea
        value={form.buyerPersonas}
        onChange={(e) => updateField("buyerPersonas", e.target.value)}
      />

      <label>Pain Points (one per line)</label>
      <textarea
        value={form.painPoints}
        onChange={(e) => updateField("painPoints", e.target.value)}
      />

      <label>Buying Signals (one per line)</label>
      <textarea
        value={form.buyingSignals}
        onChange={(e) => updateField("buyingSignals", e.target.value)}
      />

      <label>Budget Potential</label>
      <input
        value={form.budgetPotential}
        onChange={(e) => updateField("budgetPotential", e.target.value)}
      />

      <div className="button-row">
        <button type="submit" className="primary" disabled={isSaving}>
          {isSaving ? "Saving..." : "Save changes"}
        </button>
        <button type="button" onClick={onCancel} disabled={isSaving}>
          Cancel
        </button>
      </div>
    </form>
  );
}

export default IcpEditForm;
