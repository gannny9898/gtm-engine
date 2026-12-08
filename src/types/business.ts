
// What the business form collects.
export interface BusinessInput {
  businessName: string;
  businessType: string;
  problem: string;
  solution: string;
  targetGeography: string;
  businessModel: string;
  averageDealSize: string;
  industries: string;
  website: string;
  existingCustomers: string;
  competitors: string;
}

// A business saved in Supabase.
export interface Business extends BusinessInput {
  id: string;
  createdAt: string;
}

export const emptyBusinessInput: BusinessInput = {
  businessName: "",
  businessType: "service",
  problem: "",
  solution: "",
  targetGeography: "",
  businessModel: "B2B",
  averageDealSize: "",
  industries: "",
  website: "",
  existingCustomers: "",
  competitors: "",
};
