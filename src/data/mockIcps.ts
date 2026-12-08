
import type { ICP } from "../types/icp";

export const mockIcps: ICP[] = [
  {
    id: "icp-1",
    name: "Growing E-commerce Companies",
    description:
      "E-commerce businesses looking to improve customer acquisition and automate marketing.",
    industry: ["E-commerce", "Retail"],
    companySize: "50–200 employees",
    geography: ["India"],
    buyerPersonas: ["Head of Marketing", "Growth Manager"],
    painPoints: [
      "High customer acquisition costs",
      "Manual lead management",
      "Low customer retention"
    ],
    buyingSignals: [
      "Recently raised funding",
      "Hiring marketing professionals",
      "Expanding into new markets"
    ],
    budgetPotential: "Medium to High",
    confidenceScore: 85,
    reasoning:
      "Growing e-commerce companies often need scalable marketing and customer acquisition systems.",
    evidence: [
      "The business operates in a competitive customer acquisition market."
    ],
    assumptions: [
      "The company has an active marketing budget.",
      "The company is willing to invest in automation."
    ]
  },
  {
    id: "icp-2",
    name: "B2B SaaS Companies",
    description:
      "Software companies that need predictable lead generation and sales pipelines.",
    industry: ["SaaS", "Technology"],
    companySize: "20–200 employees",
    geography: ["India", "United States"],
    buyerPersonas: ["Founder", "VP of Sales", "Head of Growth"],
    painPoints: [
      "Inconsistent lead generation",
      "Long sales cycles",
      "Poor sales follow-up"
    ],
    buyingSignals: [
      "Hiring sales development representatives",
      "Launching a new product",
      "Expanding sales operations"
    ],
    budgetPotential: "High",
    confidenceScore: 90,
    reasoning:
      "B2B SaaS companies depend on a consistent pipeline to support revenue growth.",
    evidence: [
      "Recurring-revenue businesses need continuous customer acquisition."
    ],
    assumptions: [
      "The company has a dedicated sales team.",
      "The company has budget for GTM tools."
    ]
  },
  {
    id: "icp-3",
    name: "IT Services Companies",
    description:
      "IT service providers looking to acquire more enterprise and mid-market clients.",
    industry: ["IT Services", "Consulting"],
    companySize: "50–500 employees",
    geography: ["India", "United Kingdom"],
    buyerPersonas: ["Founder", "Business Development Head"],
    painPoints: [
      "Difficulty finding qualified prospects",
      "Dependence on referrals",
      "Low outbound sales efficiency"
    ],
    buyingSignals: [
      "Expanding service offerings",
      "Hiring business development executives",
      "Entering new geographical markets"
    ],
    budgetPotential: "Medium to High",
    confidenceScore: 78,
    reasoning:
      "IT service providers often need structured outbound prospecting to reach new clients.",
    evidence: [
      "B2B service businesses need a reliable source of qualified opportunities."
    ],
    assumptions: [
      "The company has capacity to serve additional clients.",
      "The company is investing in outbound sales."
    ]
  }
];

