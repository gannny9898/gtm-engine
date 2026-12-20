// Offline tests for the ICP engine (no network, no API key).
// Run: npm run test:icp
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { generateIcpsResponseSchema } from "../../src/lib/schemas.ts";
import type { IcpDraft } from "../../supabase/functions/_shared/icpTypes.ts";
import { icpSignature } from "../../supabase/functions/generate-icps/assemble.ts";
import { buildDemoIcps } from "../../supabase/functions/generate-icps/demo.ts";
import {
  resolveOrigin,
  sanitizeEvidence,
  sanitizePainPoints,
  sanitizeSignals,
} from "../../supabase/functions/generate-icps/evidence.ts";
import { type ModelCaller, runIcpPipeline } from "../../supabase/functions/generate-icps/pipeline.ts";
import { DISCOVERY_PROMPT, PROFILE_PROMPT } from "../../supabase/functions/generate-icps/prompts.ts";
import {
  computeConfidence,
  computeFitScore,
  DEFAULT_WEIGHTS,
  loadWeights,
} from "../../supabase/functions/generate-icps/scoring.ts";
import { compareSegments, dice, tokenize } from "../../supabase/functions/generate-icps/similarity.ts";
import { ALL_PROFILES, meatSupply } from "./profiles.ts";

function allPairsDistinct(icps: IcpDraft[]): void {
  for (let i = 0; i < icps.length; i++) {
    for (let j = i + 1; j < icps.length; j++) {
      const result = compareSegments(icpSignature(icps[i]), icpSignature(icps[j]));
      assert.equal(
        result.isDuplicate,
        false,
        `“${icps[i].name}” and “${icps[j].name}” are near-duplicates (${result.score})`,
      );
    }
  }
}

// ---------------------------------------------------------------------
describe("similarity", () => {
  const base = {
    industry: "Food service — full-service restaurant chains",
    useCase: "Daily standing orders of custom-cut meat",
    buyer: "Purchase Manager",
    pain: "Inconsistent quality and late deliveries",
    purchasing: "Recurring daily orders on credit",
    businessModel: "Dine-in restaurants",
  };

  it("treats a size-only variant as a duplicate", () => {
    const bigger = { ...base, industry: "Food service — large enterprise restaurant chains" };
    assert.equal(compareSegments(base, bigger).isDuplicate, true);
  });

  it("treats same industry + same use case as a duplicate even with a different buyer", () => {
    const otherBuyer = { ...base, buyer: "Head Chef", purchasing: "Weekly orders" };
    assert.equal(compareSegments(base, otherBuyer).isDuplicate, true);
  });

  it("keeps segments with a different industry, use case and buyer apart", () => {
    const hospital = {
      industry: "Healthcare — hospital patient kitchens",
      useCase: "Contracted supply with traceability documents for patient meals",
      buyer: "Facilities and Dietary Services Manager",
      pain: "Food-safety audits and traceability requirements",
      purchasing: "Annual tender with monthly call-offs",
      businessModel: "Private hospital network",
    };
    assert.equal(compareSegments(base, hospital).isDuplicate, false);
  });

  it("stems word forms together without merging different industries", () => {
    assert.ok((dice(tokenize("Manufacturing"), tokenize("Mid-size manufacturers")) ?? 0) === 1);
    assert.ok((dice(tokenize("Distribution"), tokenize("Distributors")) ?? 0) === 1);
    assert.equal(dice(tokenize("Hospital"), tokenize("Hospitality")), 0);
  });

  it("ignores empty dimensions instead of counting them as matches", () => {
    const sparse = { industry: "Restaurants", useCase: "", buyer: "", pain: "", purchasing: "", businessModel: "" };
    const other = { industry: "Hospitals", useCase: "", buyer: "", pain: "", purchasing: "", businessModel: "" };
    assert.equal(compareSegments(sparse, other).isDuplicate, false);
  });
});

// ---------------------------------------------------------------------
describe("scoring", () => {
  const rated = (score: number | null) =>
    Object.fromEntries(
      Object.keys(DEFAULT_WEIGHTS).map((key) => [key, { score, rationale: "test" }]),
    );

  it("maps all-5 ratings to 100 and all-1 ratings to 0", () => {
    assert.equal(computeFitScore(rated(5)).fitScore, 100);
    assert.equal(computeFitScore(rated(1)).fitScore, 0);
  });

  it("breakdown points add up to the fit score", () => {
    const { fitScore, breakdown } = computeFitScore({
      ...rated(4),
      painIntensity: { score: 2, rationale: "" },
    });
    const sum = breakdown.reduce((total, line) => total + line.points, 0);
    assert.ok(Math.abs(sum - (fitScore ?? 0)) <= 1);
  });

  it("rescales weights when a criterion cannot be rated", () => {
    const result = computeFitScore({ ...rated(5), existingCustomerSimilarity: { score: null, rationale: "" } });
    assert.equal(result.fitScore, 100);
    assert.match(result.note, /not rated/);
  });

  it("does not score with too few ratings or without problem–solution fit", () => {
    assert.equal(computeFitScore(rated(null)).fitScore, null);
    assert.equal(
      computeFitScore({ ...rated(5), problemSolutionFit: { score: null, rationale: "" } }).fitScore,
      null,
    );
  });

  it("caps segments with weak problem–solution fit", () => {
    const result = computeFitScore({ ...rated(5), problemSolutionFit: { score: 2, rationale: "" } });
    assert.equal(result.fitScore, 40);
  });

  it("weights can be overridden and change the result", () => {
    const weights = loadWeights('{"painIntensity": 100, "unknownKey": 5, "useCaseRelevance": -3}');
    assert.equal(weights.painIntensity, 100);
    assert.equal(weights.useCaseRelevance, DEFAULT_WEIGHTS.useCaseRelevance);
    const ratings = { ...rated(5), painIntensity: { score: 1, rationale: "" } };
    assert.ok(
      (computeFitScore(ratings, weights).fitScore ?? 0) < (computeFitScore(ratings).fitScore ?? 0),
    );
    assert.deepEqual(loadWeights("not json"), DEFAULT_WEIGHTS);
  });

  it("confidence rewards evidence and penalises assumptions, and demo is capped low", () => {
    const strong = computeConfidence({
      origin: "existing_customer",
      evidence: [
        { text: "a", source: "existingCustomers" },
        { text: "b", source: "problem" },
        { text: "c", source: "industries" },
      ],
      assumptions: [],
      painPoints: [{ text: "x", priority: "primary", basis: "stated", urgency: "high" }],
      missingInformationCount: 0,
      unratedCriteria: 0,
      isDemo: false,
    });
    const weak = computeConfidence({
      origin: "adjacent",
      evidence: [],
      assumptions: ["a", "b", "c", "d"],
      painPoints: [],
      missingInformationCount: 3,
      unratedCriteria: 2,
      isDemo: false,
    });
    assert.equal(strong.level, "High");
    assert.equal(weak.level, "Low");
    assert.ok(strong.score <= 90);
    const demo = computeConfidence({
      origin: "stated",
      evidence: [{ text: "a", source: "industries" }, { text: "b", source: "problem" }],
      assumptions: [],
      painPoints: [],
      missingInformationCount: 0,
      unratedCriteria: 0,
      isDemo: true,
    });
    assert.ok(demo.score <= 30);
    assert.equal(demo.level, "Low");
  });
});

// ---------------------------------------------------------------------
describe("evidence rules", () => {
  const business = meatSupply.business;

  it("downgrades 'verified' signals that have no real input behind them", () => {
    const [unsupported, supported] = sanitizeSignals(
      [
        { text: "Company is hiring chefs", type: "verified", source: "inference" },
        { text: "Already buys from three chains", type: "verified", source: "existingCustomers" },
      ],
      business,
    );
    assert.equal(unsupported.type, "potential");
    assert.equal(supported.type, "verified");
  });

  it("moves evidence citing an empty field into assumptions", () => {
    const { evidence, demoted } = sanitizeEvidence(
      [
        { text: "Website says they supply hotels", source: "website" },
        { text: "Serves restaurant chains", source: "existingCustomers" },
        { text: "Hotels probably need this", source: "inference" },
      ],
      business,
    );
    assert.deepEqual(evidence.map((item) => item.source), ["existingCustomers"]);
    assert.equal(demoted.length, 2);
  });

  it("only treats a pain as 'stated' when it matches the problem the user described", () => {
    const pain = (text: string) => ({ text, priority: "secondary" as const, basis: "stated" as const, urgency: "high" as const });
    const fromProblem = [pain("Wastage from buying the wrong quantities")];
    assert.equal(sanitizePainPoints(fromProblem, business)[0].basis, "stated");
    assert.equal(sanitizePainPoints(fromProblem, business)[0].priority, "primary");
    assert.equal(sanitizePainPoints(fromProblem, { ...business, problem: "" })[0].basis, "inferred");
    // The model claims "stated", but the user never described this problem.
    assert.equal(sanitizePainPoints([pain("Consumables invoice matching across sites")], business)[0].basis, "inferred");
  });

  it("decides the origin from the user's inputs, not the model's claim", () => {
    assert.equal(resolveOrigin("Food service Restaurants", "adjacent", business), "stated");
    assert.equal(resolveOrigin("Hospitality Hotels", "stated", business), "adjacent");
    assert.equal(resolveOrigin("Corporate catering", "existing_customer", business), "existing_customer");
    assert.equal(
      resolveOrigin("Corporate catering", "existing_customer", { ...business, existingCustomers: "" }),
      "adjacent",
    );
  });
});

// ---------------------------------------------------------------------
describe("prompts", () => {
  it("do not hardcode industries or segments", () => {
    const words = ["restaurant", "kitchen", "manufactur", "distribut", "e-commerce", "d2c", "saas", "retail", "hospital", "hotel", "pharma", "fintech", "healthcare"];
    for (const prompt of [DISCOVERY_PROMPT, PROFILE_PROMPT]) {
      for (const word of words) {
        assert.equal(prompt.toLowerCase().includes(word), false, `prompt mentions “${word}”`);
      }
    }
  });
});

// ---------------------------------------------------------------------
// The full pipeline against a scripted model.
describe("pipeline (scripted model)", () => {
  const candidate = (id: string, overrides: Record<string, unknown>) => ({
    id,
    businessModel: "",
    primaryUseCase: "",
    decisionMaker: "",
    purchasingBehaviour: "",
    primaryPain: "",
    origin: "stated",
    fitMechanism: "",
    preliminaryFit: 3,
    subIndustry: "",
    ...overrides,
  });

  const discovery = {
    problemCore: {
      jobToBeDone: "Reliable supply of ready-to-cook protein",
      outcome: "Consistent dishes without wastage",
      deliveryConstraints: ["Cold-chain radius around Pune and Mumbai"],
      poorFit: ["Households"],
    },
    candidates: [
      candidate("c1", {
        name: "Restaurant chains", industry: "Food service", subIndustry: "Full-service restaurant chains",
        businessModel: "Dine-in restaurants", primaryUseCase: "Daily standing orders of custom-cut meat",
        decisionMaker: "Purchase Manager", purchasingBehaviour: "Recurring daily orders on credit",
        primaryPain: "Inconsistent quality and late deliveries", preliminaryFit: 5,
      }),
      // Same segment, only bigger: must be rejected.
      candidate("c2", {
        name: "Enterprise restaurant chains", industry: "Food service", subIndustry: "Large restaurant chains",
        businessModel: "Dine-in restaurants", primaryUseCase: "Daily standing orders of custom-cut meat",
        decisionMaker: "Purchase Manager", purchasingBehaviour: "Recurring daily orders on credit",
        primaryPain: "Inconsistent quality and late deliveries", preliminaryFit: 4,
      }),
      candidate("c3", {
        name: "Delivery-only kitchens", industry: "Cloud kitchens", subIndustry: "Multi-brand delivery kitchens",
        businessModel: "Delivery-only virtual brands", primaryUseCase: "Portion-controlled cuts for standard recipes",
        decisionMaker: "Kitchen Operations Head", purchasingBehaviour: "Twice-weekly orders",
        primaryPain: "Food cost variance across brands", preliminaryFit: 4,
      }),
      candidate("c4", {
        name: "Corporate cafeteria operators", industry: "Contract catering", subIndustry: "Corporate cafeterias",
        businessModel: "Contract caterers", primaryUseCase: "Bulk contracted supply with compliance documents",
        decisionMaker: "Procurement Head", purchasingBehaviour: "Annual contract with weekly call-offs",
        primaryPain: "Audit and hygiene compliance", origin: "existing_customer", preliminaryFit: 4,
      }),
      candidate("c5", {
        name: "Hotel banqueting", industry: "Hospitality", subIndustry: "Hotel banquets and events",
        businessModel: "Hotels with event venues", primaryUseCase: "Large irregular orders for events",
        decisionMaker: "Executive Chef", purchasingBehaviour: "Event-driven bulk orders",
        primaryPain: "Volume spikes the regular supplier cannot meet", origin: "adjacent",
        fitMechanism: "Weddings and conferences need large volumes of meat at short notice.", preliminaryFit: 3,
      }),
      // Adjacent without a reason: must be rejected.
      candidate("c6", {
        name: "Pet food makers", industry: "Pet food", origin: "adjacent", fitMechanism: "", preliminaryFit: 2,
        primaryUseCase: "Meat by-products",
      }),
      candidate("c7", {
        name: "Hotel events", industry: "Hospitality", subIndustry: "Hotel event catering",
        businessModel: "Hotels", primaryUseCase: "Large orders for weddings and events",
        decisionMaker: "Banquet Manager", purchasingBehaviour: "Seasonal orders",
        primaryPain: "Wedding season shortages", origin: "adjacent",
        fitMechanism: "Wedding season creates peak demand.", preliminaryFit: 2,
      }),
    ],
  };

  const profiled: string[][] = [];

  const fakeModel: ModelCaller = (system, user) => {
    if (system === DISCOVERY_PROMPT) return Promise.resolve(discovery);

    const { segments } = JSON.parse(user) as { segments: Record<string, string>[] };
    profiled.push(segments.map((segment) => segment.id));
    return Promise.resolve({
      icps: segments.map((segment, index) => ({
        candidateId: segment.id,
        name: segment.name,
        summary: `${segment.name} that ${segment.primaryUseCase}`,
        industry: segment.industry,
        subIndustry: segment.subIndustry,
        businessModel: segment.businessModel,
        companySize: "20–200 employees",
        revenueRange: "",
        geography: ["Pune", "Mumbai"],
        useCases: [segment.primaryUseCase],
        // Strings instead of objects: the schema must accept them.
        buyerPersonas: [{ title: segment.decisionMaker, role: "economic_buyer" }, "Head Chef"],
        painPoints: [{ text: segment.primaryPain, priority: "primary", basis: "stated", urgency: "high" }],
        existingAlternatives: ["Local wholesale markets"],
        purchasingBehaviour: { pattern: segment.purchasingBehaviour, frequency: "", salesCycle: "2–4 weeks" },
        triggerEvents: ["Opening a new outlet"],
        buyingSignals: [
          { text: "Company recently raised funding", type: "verified", source: "inference" },
          { text: "Hiring kitchen staff", type: "potential", source: "inference" },
        ],
        whyTheyNeedIt: segment.primaryPain,
        whyWeCanServe: "Cold-chain delivery in Pune and Mumbai",
        differentiator: segment.primaryUseCase,
        dealValue: { range: "₹40,000–₹1,50,000 / month", basis: "averageDealSize" },
        ratings: {
          problemSolutionFit: { score: 5 - Math.min(index, 2), rationale: "fit" },
          useCaseRelevance: 4,
          purchasingCapacity: { score: 4, rationale: "budget" },
          painIntensity: { score: 4, rationale: "pain" },
          decisionMakerAccess: { score: 3, rationale: "access" },
          geographicFeasibility: { score: 5, rationale: "local" },
          existingCustomerSimilarity: { score: segment.origin === "existing_customer" ? 5 : 2, rationale: "" },
        },
        evidence: [
          { text: "Existing customers include restaurant chains", source: "existingCustomers" },
          { text: "Their website mentions events", source: "website" },
        ],
        assumptions: ["Volumes justify daily delivery"],
        confidenceReasoning: "Partly supported by existing customers.",
      })),
    });
  };

  it("discovers, de-duplicates, profiles and scores distinct segments", async () => {
    const { icps, summary } = await runIcpPipeline(meatSupply.business, meatSupply.analysis, fakeModel);

    // Stage 1 rejected the size-only duplicate, the adjacent industry with
    // no mechanism, and the second hotel segment.
    assert.deepEqual(profiled[0], ["c1", "c3", "c4", "c5"]);
    const reasons = Object.fromEntries(summary.rejected.map((item) => [item.name, item.reason]));
    assert.match(reasons["Enterprise restaurant chains"], /Near-duplicate of “Restaurant chains”/);
    assert.match(reasons["Pet food makers"], /without a concrete reason/);
    assert.match(reasons["Hotel events"], /Near-duplicate of “Hotel banqueting”/);
    assert.equal(summary.candidatesConsidered, 7);

    assert.equal(icps.length, 4);
    allPairsDistinct(icps);

    // Ranked by fit score.
    const scores = icps.map((icp) => icp.fitScore ?? -1);
    assert.deepEqual(scores, [...scores].sort((a, b) => b - a));

    for (const icp of icps) {
      assert.ok(icp.fitScore !== null && icp.fitScore > 0);
      assert.equal(icp.details.buyingSignals[0].type, "potential", "unsupported 'verified' signal downgraded");
      assert.ok(icp.details.evidence.every((item) => item.source !== "website"));
      assert.ok(icp.assumptions.some((text) => text.startsWith("Unverified:")));
      assert.equal(icp.details.personas[1].role, "unknown");
      assert.equal(icp.details.scoreBreakdown.length, 7);
    }

    const byName = Object.fromEntries(icps.map((icp) => [icp.name, icp]));
    assert.equal(byName["Restaurant chains"].details.origin, "stated");
    assert.equal(byName["Corporate cafeteria operators"].details.origin, "existing_customer");
    assert.equal(byName["Hotel banqueting"].details.origin, "adjacent");
    assert.ok(byName["Hotel banqueting"].details.fitMechanism.length > 0);

    // The browser accepts what the function returns.
    const parsed = generateIcpsResponseSchema.safeParse({ icps, isDemo: false, notice: null, summary });
    assert.ok(parsed.success, JSON.stringify(parsed.error?.issues));
  });

  it("throws when the model fails, so the function falls back to demo", async () => {
    const failing: ModelCaller = () => Promise.reject(new Error("API down"));
    await assert.rejects(runIcpPipeline(meatSupply.business, meatSupply.analysis, failing));
  });

  it("throws on a reply with no usable candidates", async () => {
    const empty: ModelCaller = () => Promise.resolve({ problemCore: {}, candidates: [{ name: "" }] });
    await assert.rejects(runIcpPipeline(meatSupply.business, meatSupply.analysis, empty));
  });
});

// ---------------------------------------------------------------------
describe("demo fallback (three business profiles)", () => {
  for (const profile of ALL_PROFILES) {
    it(`${profile.key}: honest, distinct, never split by size`, () => {
      const icps = buildDemoIcps(profile.business, profile.analysis);

      assert.ok(icps.length >= 1 && icps.length <= 5);
      const names = icps.map((icp) => icp.name.toLowerCase());
      assert.equal(new Set(names).size, names.length, "duplicate segment names");

      for (const icp of icps) {
        assert.equal(icp.fitScore, null, "demo must not be scored");
        assert.equal(icp.confidenceLevel, "Low");
        assert.equal(icp.companySize, "", "demo must not invent size segments");
        assert.doesNotMatch(icp.name, /\b(small|mid-market|enterprise)\b/i);
        assert.ok(icp.assumptions.some((text) => /not market research/i.test(text)));
        assert.ok(icp.details.buyingSignals.every((signal) => signal.type === "potential"));
      }

      const parsed = generateIcpsResponseSchema.safeParse({ icps, isDemo: true, notice: "demo" });
      assert.ok(parsed.success, JSON.stringify(parsed.error?.issues));
    });
  }

  it("segments reflect each business's own inputs", () => {
    const industriesOf = (key: string) =>
      buildDemoIcps(
        ALL_PROFILES.find((p) => p.key === key)!.business,
        ALL_PROFILES.find((p) => p.key === key)!.analysis,
      ).map((icp) => icp.name);

    assert.deepEqual(industriesOf("meat-supply").sort(), [
      "Cloud kitchens",
      "Institutional caterers",
      "Lookalikes of your existing customers",
      "Restaurants",
    ]);
    // "Mid-size manufacturers" / "Distributors" from the analysis repeat the
    // user's own industries, so they are merged, not shown twice.
    assert.deepEqual(industriesOf("b2b-saas").sort(), [
      "Distribution",
      "Lookalikes of your existing customers",
      "Manufacturing",
      "Multi-location businesses",
    ]);
    assert.ok(industriesOf("digital-agency").includes("D2C brands"));
  });
});

// ---------------------------------------------------------------------
// Editing an ICP in the UI keeps the structured profile honest.
describe("ICP editing", () => {
  it("keeps labels on unchanged items and marks new ones as user-written", async () => {
    const { applyEditsToDetails } = await import("../../src/lib/icpEdits.ts");
    const { icpDetailsSchema } = await import("../../src/lib/schemas.ts");

    const [icp] = buildDemoIcps(meatSupply.business, meatSupply.analysis);
    const details = icpDetailsSchema.parse(JSON.parse(JSON.stringify(icp.details)));
    const keptPain = details.painPoints[0];
    const keptSignal = details.buyingSignals[0];

    const edited = applyEditsToDetails(details, {
      name: icp.name,
      description: icp.description,
      industry: icp.industry,
      companySize: "20–100 employees",
      geography: icp.geography,
      buyerPersonas: [...icp.buyerPersonas, "Operations Director"],
      painPoints: [keptPain.text, "Menu prices squeezed by meat costs"],
      buyingSignals: [keptSignal.text, "Visited our stall at a trade show"],
      budgetPotential: "₹60,000 / month",
    });

    assert.deepEqual(edited.painPoints[0], keptPain);
    assert.equal(edited.painPoints[1].basis, "user");
    assert.deepEqual(edited.buyingSignals[0], keptSignal);
    assert.deepEqual(edited.buyingSignals[1], {
      text: "Visited our stall at a trade show",
      type: "user",
      source: "user",
    });
    assert.equal(edited.personas.at(-1)?.role, "unknown");
    assert.deepEqual(edited.dealValue, { range: "₹60,000 / month", basis: "Edited by you." });
    // Scores are left as generated.
    assert.deepEqual(edited.scoreBreakdown, details.scoreBreakdown);
  });

  it("reads ICPs saved before v2 (details = {}) as having no profile", async () => {
    const { icpDetailsSchema } = await import("../../src/lib/schemas.ts");
    assert.equal(icpDetailsSchema.safeParse({}).success, false);
  });
});
