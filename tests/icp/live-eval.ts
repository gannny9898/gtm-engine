// Live evaluation of the ICP engine against the real model.
// Runs the same pipeline as the generate-icps Edge Function for three very
// different businesses, prints the ICPs and checks that:
//   1. each business gets distinct ICPs (no near-duplicates),
//   2. no business gets ICPs that differ only by size,
//   3. the three businesses get different segments from one another,
//   4. "verified" signals and evidence only cite inputs that exist.
//
// Run:  OPENAI_API_KEY=... npm run eval:icp      (optional: OPENAI_MODEL)
// Writes the full JSON output to tests/icp/output/ (git-ignored).
import { mkdirSync, writeFileSync } from "node:fs";
import { callOpenAIJson } from "../../supabase/functions/_shared/openai.ts";
import type { IcpDraft } from "../../supabase/functions/_shared/icpTypes.ts";
import { icpSignature } from "../../supabase/functions/generate-icps/assemble.ts";
import { hasInput } from "../../supabase/functions/generate-icps/evidence.ts";
import { runIcpPipeline } from "../../supabase/functions/generate-icps/pipeline.ts";
import { compareSegments, dice, tokenize } from "../../supabase/functions/generate-icps/similarity.ts";
import { ALL_PROFILES } from "./profiles.ts";

if (!process.env.OPENAI_API_KEY) {
  console.error("Set OPENAI_API_KEY to run the live evaluation.");
  process.exit(1);
}

const failures: string[] = [];
const check = (ok: boolean, message: string) => {
  console.log(`  ${ok ? "✔" : "✘"} ${message}`);
  if (!ok) failures.push(message);
};

const outputDir = new URL("./output/", import.meta.url);
mkdirSync(outputDir, { recursive: true });

const results: { key: string; icps: IcpDraft[] }[] = [];

for (const profile of ALL_PROFILES) {
  const started = Date.now();
  console.log(`\n=== ${profile.key} (${profile.business.businessType}) ===`);
  const { icps, summary } = await runIcpPipeline(profile.business, profile.analysis, callOpenAIJson);
  console.log(`Problem core: ${summary.problemCore}`);
  console.log(
    `${summary.candidatesConsidered} candidates → ${icps.length} ICPs in ${((Date.now() - started) / 1000).toFixed(1)}s`,
  );
  for (const item of summary.rejected) console.log(`  rejected: ${item.name} — ${item.reason}`);

  for (const icp of icps) {
    const d = icp.details;
    console.log(
      `\n  • ${icp.name}  [fit ${icp.fitScore ?? "n/a"} · ${icp.confidenceLevel} confidence · ${d.origin}]`,
    );
    console.log(`    industry: ${icp.industry.join(" / ")} | model: ${d.businessModel}`);
    console.log(`    size: ${icp.companySize} ${d.revenueRange && `| revenue: ${d.revenueRange}`} | deal: ${icp.budgetPotential}`);
    console.log(`    use cases: ${d.useCases.join("; ")}`);
    console.log(`    buyers: ${d.personas.map((p) => `${p.title} (${p.role})`).join(", ")}`);
    console.log(`    primary pain: ${d.painPoints.filter((p) => p.priority === "primary").map((p) => `${p.text} [${p.basis}]`).join("; ")}`);
    console.log(`    buying: ${d.purchasingBehaviour.pattern} · ${d.purchasingBehaviour.frequency} · cycle ${d.purchasingBehaviour.salesCycle}`);
    if (d.origin === "adjacent") console.log(`    why this industry: ${d.fitMechanism}`);
    console.log(`    evidence: ${d.evidence.length} item(s), assumptions: ${icp.assumptions.length}`);
  }

  console.log("\n  Checks:");
  check(icps.length >= 3, `at least 3 ICPs (got ${icps.length})`);

  let duplicates = 0;
  let sizeOnly = 0;
  for (let i = 0; i < icps.length; i++) {
    for (let j = i + 1; j < icps.length; j++) {
      if (compareSegments(icpSignature(icps[i]), icpSignature(icps[j])).isDuplicate) duplicates++;
      const sameIndustry = (dice(tokenize(icps[i].industry.join(" ")), tokenize(icps[j].industry.join(" "))) ?? 0) >= 0.8;
      const sameUseCase = (dice(tokenize(icps[i].details.useCases.join(" ")), tokenize(icps[j].details.useCases.join(" "))) ?? 0) >= 0.6;
      if (sameIndustry && sameUseCase) sizeOnly++;
    }
  }
  check(duplicates === 0, "no near-duplicate ICPs");
  check(sizeOnly === 0, "no ICPs that differ only by size");

  const industries = new Set(icps.map((icp) => icp.industry[0]?.toLowerCase()));
  check(industries.size >= Math.min(3, icps.length), `covers several industries (${industries.size})`);

  const badVerified = icps.flatMap((icp) =>
    icp.details.buyingSignals.filter((s) => s.type === "verified" && !hasInput(profile.business, s.source))
  );
  check(badVerified.length === 0, "every 'verified' signal cites a filled-in input");
  check(
    icps.every((icp) => icp.details.evidence.every((e) => e.source === "analysis" || hasInput(profile.business, e.source))),
    "every evidence item cites a filled-in input or the analysis",
  );
  check(icps.every((icp) => icp.fitScore !== null), "every ICP is scored");

  writeFileSync(new URL(`${profile.key}.json`, outputDir), JSON.stringify({ summary, icps }, null, 2));
  results.push({ key: profile.key, icps });
}

console.log("\n=== Across businesses ===");
for (let a = 0; a < results.length; a++) {
  for (let b = a + 1; b < results.length; b++) {
    let overlaps = 0;
    for (const x of results[a].icps) {
      for (const y of results[b].icps) {
        if (compareSegments(icpSignature(x), icpSignature(y)).isDuplicate) overlaps++;
      }
    }
    check(overlaps === 0, `${results[a].key} and ${results[b].key} share no segments`);
  }
}

console.log(failures.length === 0 ? "\nAll checks passed." : `\n${failures.length} check(s) failed.`);
process.exit(failures.length === 0 ? 0 : 1);
