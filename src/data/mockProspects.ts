
import type { Prospect } from "../types/prospect";

export const mockProspects: Prospect[] = [
  {
    id: "prospect-1",
    companyName: "TechGrowth Solutions",
    website: "https://example.com",
    industry: "SaaS",
    employeeCount: 85,
    location: "Bengaluru, India",
    contactName: "Rahul Sharma",
    jobTitle: "Head of Sales",
    email: "rahul@example.com",
    linkedinUrl: null,
    matchedIcpId: "icp-2",
    matchScore: 92,
    matchReason: [
      "Matches the target SaaS industry",
      "Company size fits the ICP",
      "Relevant sales decision-maker identified"
    ],
    source: "Mock Data"
  },
  {
    id: "prospect-2",
    companyName: "RetailNova",
    website: "https://example.org",
    industry: "E-commerce",
    employeeCount: 120,
    location: "Mumbai, India",
    contactName: "Priya Mehta",
    jobTitle: "Growth Manager",
    email: "priya@example.org",
    linkedinUrl: null,
    matchedIcpId: "icp-1",
    matchScore: 88,
    matchReason: [
      "Matches the e-commerce industry",
      "Company size fits the ICP",
      "Relevant growth decision-maker identified"
    ],
    source: "Mock Data"
  },
  {
    id: "prospect-3",
    companyName: "CloudBridge Technologies",
    website: "https://example.net",
    industry: "IT Services",
    employeeCount: 250,
    location: "Pune, India",
    contactName: "Amit Verma",
    jobTitle: "Business Development Head",
    email: "amit@example.net",
    linkedinUrl: null,
    matchedIcpId: "icp-3",
    matchScore: 85,
    matchReason: [
      "Matches the IT services industry",
      "Company size fits the ICP",
      "Relevant business development decision-maker identified"
    ],
    source: "Mock Data"
  }
];



