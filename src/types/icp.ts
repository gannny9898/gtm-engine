
export interface ICP {
    id: string;
  
    name: string;
    description: string;
  
    industry: string[];
    companySize: string;
    geography: string[];
  
    buyerPersonas: string[];
  
    painPoints: string[];
    buyingSignals: string[];
  
    budgetPotential: string;
  
    confidenceScore: number;
    reasoning: string;
  
    evidence: string[];
    assumptions: string[];
  }
  
// An ICP saved in Supabase, with its selection / approval state.
export interface SavedIcp extends ICP {
  businessId: string;
  isSelected: boolean;
  isApproved: boolean;
  isDemo: boolean;
}

// The ICP fields a user can edit.
export type IcpEdits = Pick<
  ICP,
  | "name"
  | "description"
  | "industry"
  | "companySize"
  | "geography"
  | "buyerPersonas"
  | "painPoints"
  | "buyingSignals"
  | "budgetPotential"
>;
