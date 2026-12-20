import type { IcpDetails, IcpEdits } from "../types/icp";

// Keeps the structured profile in step with edits to the flat fields.
// Unchanged items keep their labels; new or reworded items are marked as
// written by the user (not evidence, not model output).
export function applyEditsToDetails(details: IcpDetails, edits: IcpEdits): IcpDetails {
  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

  return {
    ...details,
    painPoints: edits.painPoints.map(
      (text, index) =>
        details.painPoints.find((pain) => same(pain.text, text)) ?? {
          text,
          priority: index === 0 ? "primary" : "secondary",
          basis: "user",
          urgency: "unknown",
        }
    ),
    buyingSignals: edits.buyingSignals.map(
      (text) =>
        details.buyingSignals.find((signal) => same(signal.text, text)) ?? {
          text,
          type: "user",
          source: "user",
        }
    ),
    personas: edits.buyerPersonas.map(
      (title) =>
        details.personas.find((persona) => same(persona.title, title)) ?? { title, role: "unknown" }
    ),
    dealValue: same(details.dealValue.range, edits.budgetPotential)
      ? details.dealValue
      : { range: edits.budgetPotential, basis: "Edited by you." },
  };
}
