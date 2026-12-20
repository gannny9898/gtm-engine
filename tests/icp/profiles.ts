// Three deliberately different business profiles for testing the ICP
// engine. These are fictional test inputs (not customers or real data).
// The analyses stand in for what analyze-business would return, so the
// ICP stage can be tested on its own.
import type { BusinessAnalysis, BusinessInput } from "../../supabase/functions/_shared/schemas.ts";

export interface TestProfile {
  key: string;
  business: BusinessInput;
  analysis: BusinessAnalysis;
}

export const meatSupply: TestProfile = {
  key: "meat-supply",
  business: {
    businessName: "Test Meat Supply Co.",
    businessType: "Wholesale meat supplier",
    problem:
      "Food businesses struggle to get consistent-quality, hygienically processed meat delivered on time, " +
      "in the cuts and quantities they need, without wastage.",
    solution:
      "Daily cold-chain delivery of custom-cut chicken, mutton and fish from a certified processing unit, " +
      "with standing orders and 15-day credit terms.",
    targetGeography: "Pune, Mumbai",
    businessModel: "B2B",
    averageDealSize: "₹40,000–₹1,50,000 per month per customer",
    industries: "Restaurants, Cloud kitchens",
    website: "",
    existingCustomers: "Three restaurant chains in Pune; one corporate cafeteria operator",
    competitors: "Local wholesale markets, unorganised butchers, national frozen-meat brands",
  },
  analysis: {
    business_summary:
      "A B2B wholesale meat supplier in Pune and Mumbai offering custom cuts with cold-chain delivery and credit.",
    offering: "Custom-cut fresh meat and fish with daily cold-chain delivery and credit terms.",
    problems_solved: [
      "Inconsistent meat quality and cuts",
      "Unreliable delivery timing",
      "Wastage from buying the wrong quantities",
      "Hygiene and food-safety compliance risk",
    ],
    customer_categories: ["Restaurants", "Cloud kitchens", "Institutional caterers"],
    industries: ["Food service", "Hospitality"],
    buyer_personas: ["Owner", "Head Chef", "Purchase Manager"],
    buying_signals: ["New outlet openings", "Menu expansion", "Food-safety audit failures"],
    assumptions: ["Customers value cold-chain reliability over the lowest price"],
    missing_information: ["Company website", "Daily processing capacity"],
    confidence_score: 70,
    confidence_reason: "Clear problem and customers; capacity limits unknown.",
  },
};

export const b2bSaas: TestProfile = {
  key: "b2b-saas",
  business: {
    businessName: "Test Invoice Automation",
    businessType: "B2B SaaS",
    problem:
      "Finance teams spend days every month keying supplier invoices into their ERP by hand, " +
      "causing late payments, duplicate payments and month-end delays.",
    solution:
      "AI invoice capture and three-way matching that posts approved supplier invoices straight into " +
      "Tally, SAP Business One and Zoho Books, with approval workflows.",
    targetGeography: "India, UAE",
    businessModel: "B2B SaaS subscription",
    averageDealSize: "$6,000–$18,000 ARR",
    industries: "Manufacturing, Distribution",
    website: "",
    existingCustomers: "Two mid-size auto-parts manufacturers; a pharmaceutical distributor",
    competitors: "Manual data entry, generic OCR tools, ERP add-ons",
  },
  analysis: {
    business_summary:
      "SaaS that automates supplier-invoice processing and posting into mid-market ERPs for finance teams.",
    offering: "AI invoice capture, three-way matching and ERP posting with approvals.",
    problems_solved: [
      "Manual invoice data entry",
      "Duplicate and late supplier payments",
      "Slow month-end close",
    ],
    customer_categories: ["Mid-size manufacturers", "Distributors", "Multi-location businesses"],
    industries: ["Manufacturing", "Wholesale distribution"],
    buyer_personas: ["CFO", "Finance Controller", "Accounts Payable Manager"],
    buying_signals: ["ERP migration", "Hiring AP clerks", "Audit findings on payables"],
    assumptions: ["Target customers process more than 500 invoices per month"],
    missing_information: ["Company website", "Pricing tiers"],
    confidence_score: 72,
    confidence_reason: "Well-defined problem and buyer; volume thresholds unvalidated.",
  },
};

export const digitalAgency: TestProfile = {
  key: "digital-agency",
  business: {
    businessName: "Test Digital Studio",
    businessType: "IT services and digital agency",
    problem:
      "Growing brands lack the in-house skills to build and run fast, conversion-focused online stores " +
      "and apps, and lose sales to slow sites and poor checkout experiences.",
    solution:
      "Custom e-commerce builds on Shopify and headless stacks, mobile apps, and ongoing CRO and " +
      "performance-marketing retainers.",
    targetGeography: "India, United Kingdom",
    businessModel: "Project fees plus monthly retainers",
    averageDealSize: "₹8–25 lakh per project; ₹1.5–4 lakh per month retainer",
    industries: "D2C brands, E-commerce",
    website: "",
    existingCustomers: "Four D2C apparel brands; a regional furniture retailer",
    competitors: "Freelancers, larger full-service agencies, in-house tech teams",
  },
  analysis: {
    business_summary:
      "A digital agency building e-commerce sites and apps and running conversion and growth retainers.",
    offering: "E-commerce and app development plus CRO and performance-marketing retainers.",
    problems_solved: [
      "Slow, low-converting online stores",
      "No in-house engineering capability",
      "Poor checkout and app experience",
    ],
    customer_categories: ["D2C brands", "Omnichannel retailers"],
    industries: ["Retail", "E-commerce"],
    buyer_personas: ["Founder", "Head of E-commerce", "Marketing Director"],
    buying_signals: ["Replatforming", "Raising a funding round", "Launching a new product line"],
    assumptions: ["Clients prefer one partner for build and growth"],
    missing_information: ["Company website", "Team size and delivery capacity"],
    confidence_score: 68,
    confidence_reason: "Clear services and examples; capacity unknown.",
  },
};

export const ALL_PROFILES = [meatSupply, b2bSaas, digitalAgency];
