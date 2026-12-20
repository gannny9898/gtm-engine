// Display labels for ICP v2 fields.

export const ORIGIN_LABELS: Record<string, { label: string; title: string }> = {
  stated: {
    label: "Your industry",
    title: "An industry or category you entered in the business form",
  },
  existing_customer: {
    label: "Customer lookalike",
    title: "Resembles the existing customers you listed",
  },
  adjacent: {
    label: "Adjacent industry",
    title: "A different industry the model believes has the same problem. Validate before targeting.",
  },
};

export const SOURCE_LABELS: Record<string, string> = {
  problem: "Problem you solve",
  solution: "Your solution",
  industries: "Industries you entered",
  existingCustomers: "Your existing customers",
  competitors: "Competitors you listed",
  targetGeography: "Your target geography",
  businessModel: "Your business model",
  averageDealSize: "Your average deal size",
  businessType: "Your business type",
  website: "Your website",
  analysis: "AI business analysis",
  inference: "Model inference",
  user: "Edited by you",
};

export const ROLE_LABELS: Record<string, string> = {
  economic_buyer: "economic buyer",
  champion: "champion",
  user: "user",
  influencer: "influencer",
  gatekeeper: "gatekeeper",
};

export function confidenceTone(level: string): "success" | "accent" | "warning" {
  if (level === "High") return "success";
  if (level === "Medium") return "accent";
  return "warning";
}
