
export interface Prospect {
    id: string;
  
    companyName: string;
    website: string;
    industry: string;
    employeeCount: number | null;
    location: string;
  
    contactName: string;
    jobTitle: string;
    email: string | null;
    linkedinUrl: string | null;
  
    matchedIcpId: string;
  
    matchScore: number;
    matchReason: string[];
  
    source: string;
  }
  
// A prospect saved in Supabase.
export interface SavedProspect extends Prospect {
  businessId: string;
  isDemo: boolean;
}
