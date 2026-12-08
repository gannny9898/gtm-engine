
import type { SavedAnalysis } from "../types/analysis";
import DemoBadge from "./DemoBadge";
import Badge from "./ui/Badge";
import Card from "./ui/Card";
import Icon from "./ui/Icon";
import type { IconName } from "./ui/Icon";
import ScoreMeter from "./ui/ScoreMeter";

function InsightList({ icon, title, items }: { icon: IconName; title: string; items: string[] }) {
  return (
    <div className="insight">
      <h3 className="insight-title">
        <Icon name={icon} />
        {title}
      </h3>
      {items.length > 0 ? (
        <ul className="insight-list">
          {items.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      ) : (
        <p className="text-muted">None identified</p>
      )}
    </div>
  );
}

// AI Business Analysis (same sections as before, now from Supabase).
function AnalysisView({ savedAnalysis }: { savedAnalysis: SavedAnalysis }) {
  const { analysis, isDemo } = savedAnalysis;

  return (
    <Card
      icon="sparkles"
      title="AI Business Analysis"
      description={`Generated ${new Date(savedAnalysis.createdAt).toLocaleString()}`}
      actions={isDemo ? <DemoBadge label="Demo analysis" /> : <Badge tone="accent" icon="sparkles">AI generated</Badge>}
    >
      {isDemo && (
        <div className="callout callout-warning">
          <Icon name="flask" />
          <span>
            The AI service was unavailable, so this analysis was generated from your form
            inputs only. Treat it as a placeholder, not a verified result.
          </span>
        </div>
      )}

      <div className="analysis-summary">
        <div>
          <h3 className="insight-title">Business Summary</h3>
          <p>{analysis.business_summary}</p>
          <h3 className="insight-title">Core Offering</h3>
          <p>{analysis.offering}</p>
        </div>
        <div className="confidence-box">
          <ScoreMeter score={analysis.confidence_score} label="Confidence" />
          <p className="text-muted">{analysis.confidence_reason}</p>
        </div>
      </div>

      <div className="insight-grid">
        <InsightList icon="alert" title="Problems Solved" items={analysis.problems_solved} />
        <InsightList icon="users" title="Potential Customer Categories" items={analysis.customer_categories} />
        <InsightList icon="briefcase" title="Industries" items={analysis.industries} />
        <InsightList icon="user" title="Buyer Personas" items={analysis.buyer_personas} />
        <InsightList icon="trending" title="Buying Signals" items={analysis.buying_signals} />
        <InsightList icon="info" title="Assumptions" items={analysis.assumptions} />
        <InsightList icon="file" title="Missing Information" items={analysis.missing_information} />
      </div>
    </Card>
  );
}

export default AnalysisView;
