
import type { SavedAnalysis } from "../types/analysis";
import DemoBadge from "./DemoBadge";

function BulletList({ title, items }: { title: string; items: string[] }) {
  return (
    <>
      <h3>{title}</h3>
      {items.length > 0 ? (
        <ul>
          {items.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      ) : (
        <p className="muted">None</p>
      )}
    </>
  );
}

// AI Business Analysis (same sections as before, now from Supabase).
function AnalysisView({ savedAnalysis }: { savedAnalysis: SavedAnalysis }) {
  const { analysis, isDemo } = savedAnalysis;

  return (
    <section className="card">
      <div className="section-header">
        <h2>AI Business Analysis</h2>
        {isDemo && <DemoBadge label="Demo analysis" />}
      </div>

      {isDemo && (
        <p className="notice">
          The AI service was unavailable, so this analysis was generated from your
          form inputs only.
        </p>
      )}

      <h3>Business Summary</h3>
      <p>{analysis.business_summary}</p>

      <h3>Core Offering</h3>
      <p>{analysis.offering}</p>

      <BulletList title="Problems Solved" items={analysis.problems_solved} />
      <BulletList title="Potential Customer Categories" items={analysis.customer_categories} />
      <BulletList title="Industries" items={analysis.industries} />
      <BulletList title="Buyer Personas" items={analysis.buyer_personas} />
      <BulletList title="Buying Signals" items={analysis.buying_signals} />
      <BulletList title="Assumptions" items={analysis.assumptions} />
      <BulletList title="Missing Information" items={analysis.missing_information} />

      <h3>Confidence Score</h3>
      <p>{analysis.confidence_score}/100</p>
      <p>{analysis.confidence_reason}</p>
    </section>
  );
}

export default AnalysisView;
