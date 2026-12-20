import { ROLE_LABELS, SOURCE_LABELS } from "../lib/icpLabels";
import type { IcpDetails, SavedIcp } from "../types/icp";
import ChipList from "./ui/ChipList";
import Icon from "./ui/Icon";

// The v2 parts of an ICP card: structured pains and signals plus the
// expandable "why", buying behaviour, score and evidence sections.

function Tag({ children, tone = "neutral" }: { children: string; tone?: "neutral" | "accent" | "warning" | "success" }) {
  return <span className={`icp-tag icp-tag-${tone}`}>{children}</span>;
}

function Line({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <p className="icp-line">
      <strong>{label}:</strong> {value}
    </p>
  );
}

function List({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div className="icp-subsection">
      <h5>{title}</h5>
      <ul className="insight-list">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

const PAIN_BASIS: Record<string, { label: string; tone: "success" | "neutral" | "accent" }> = {
  stated: { label: "Stated by you", tone: "success" },
  inferred: { label: "Inferred", tone: "neutral" },
  user: { label: "Edited by you", tone: "accent" },
};

const SIGNAL_TYPE: Record<string, { label: string; tone: "success" | "neutral" | "accent" }> = {
  verified: { label: "From your input", tone: "success" },
  potential: { label: "Potential — look for", tone: "neutral" },
  user: { label: "Added by you", tone: "accent" },
};

export function PersonaChips({ icp }: { icp: SavedIcp }) {
  const personas = icp.details?.personas;
  if (!personas || personas.length === 0) return <ChipList items={icp.buyerPersonas} />;

  return (
    <ChipList
      items={personas.map((persona) =>
        ROLE_LABELS[persona.role] ? `${persona.title} · ${ROLE_LABELS[persona.role]}` : persona.title
      )}
    />
  );
}

export function PainPointList({ details }: { details: IcpDetails }) {
  if (details.painPoints.length === 0) return <p className="text-muted">—</p>;
  return (
    <ul className="icp-tagged-list">
      {details.painPoints.map((pain) => {
        const basis = PAIN_BASIS[pain.basis] ?? PAIN_BASIS.inferred;
        return (
          <li key={pain.text}>
            <span>{pain.text}</span>
            <span className="icp-tags">
              <Tag tone={pain.priority === "primary" ? "warning" : "neutral"}>
                {pain.priority === "primary" ? "Primary" : "Secondary"}
              </Tag>
              <Tag tone={basis.tone}>{basis.label}</Tag>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function SignalList({ details }: { details: IcpDetails }) {
  if (details.buyingSignals.length === 0) return <p className="text-muted">—</p>;
  return (
    <ul className="icp-tagged-list">
      {details.buyingSignals.map((signal) => {
        const type = SIGNAL_TYPE[signal.type] ?? SIGNAL_TYPE.potential;
        return (
          <li key={signal.text}>
            <span>{signal.text}</span>
            <span className="icp-tags">
              <Tag tone={type.tone}>{type.label}</Tag>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function ProfileSections({ icp, details }: { icp: SavedIcp; details: IcpDetails }) {
  const behaviour = details.purchasingBehaviour;
  const maturity = [
    details.marketMaturity && `Market: ${details.marketMaturity}`,
    details.operationalComplexity && `Operations: ${details.operationalComplexity}`,
    details.technologyMaturity && `Technology: ${details.technologyMaturity}`,
  ].filter(Boolean) as string[];

  return (
    <div className="icp-sections">
      <details className="icp-reasoning">
        <summary>Why this segment?</summary>
        <div className="icp-section-body">
          <Line label="Why they need it" value={details.whyTheyNeedIt || icp.reasoning} />
          <Line label="Why you can serve them" value={details.whyWeCanServe} />
          {details.origin === "adjacent" && (
            <Line label="Why this industry has the problem" value={details.fitMechanism} />
          )}
          <Line label="How it differs from the other segments" value={details.differentiator} />
          <List title="Use cases" items={details.useCases} />
        </div>
      </details>

      <details className="icp-reasoning">
        <summary>Buying behaviour &amp; alternatives</summary>
        <div className="icp-section-body">
          <Line label="Buying pattern" value={[behaviour.pattern, behaviour.frequency].filter(Boolean).join(" · ")} />
          <Line label="Sales cycle" value={behaviour.salesCycle} />
          <Line label="Decision process" value={details.decisionProcess} />
          <List title="What they use today" items={details.existingAlternatives} />
          <List title="Trigger events to watch for" items={details.triggerEvents} />
          <List title="Segment profile" items={maturity} />
        </div>
      </details>

      <details className="icp-reasoning">
        <summary>Score breakdown</summary>
        <div className="icp-section-body">
          {icp.fitScore === null ? (
            <p className="icp-line">{details.scoreNote || "This ICP has not been scored."}</p>
          ) : (
            <>
              <table className="icp-score-table">
                <thead>
                  <tr>
                    <th>Criterion</th>
                    <th>Weight</th>
                    <th>Rating</th>
                    <th>Points</th>
                  </tr>
                </thead>
                <tbody>
                  {details.scoreBreakdown.map((line) => (
                    <tr key={line.criterion} title={line.rationale}>
                      <td>
                        {line.label}
                        {line.rationale && <span className="icp-score-rationale">{line.rationale}</span>}
                      </td>
                      <td>{line.weight}%</td>
                      <td>{line.rating === null ? "n/a" : `${line.rating}/5`}</td>
                      <td>{line.rating === null ? "—" : line.points}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={3}>ICP fit score</td>
                    <td>{icp.fitScore}</td>
                  </tr>
                </tfoot>
              </table>
              {details.scoreNote && <p className="icp-line text-muted">{details.scoreNote}</p>}
            </>
          )}

          <div className="icp-subsection">
            <h5>Confidence: {details.confidence.level || "—"} ({details.confidence.score}/100)</h5>
            {details.confidence.reasoning && <p className="icp-line">{details.confidence.reasoning}</p>}
            {details.confidence.factors.length > 0 && (
              <ul className="insight-list">
                {details.confidence.factors.map((factor) => (
                  <li key={factor}>{factor}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </details>

      <details className="icp-reasoning">
        <summary>Evidence &amp; assumptions</summary>
        <div className="icp-section-body">
          <div className="icp-subsection">
            <h5>
              <Icon name="checkCircle" size={13} /> Evidence from your inputs
            </h5>
            {details.evidence.length > 0 ? (
              <ul className="icp-tagged-list">
                {details.evidence.map((item) => (
                  <li key={item.text}>
                    <span>{item.text}</span>
                    <span className="icp-tags">
                      <Tag tone={item.source === "analysis" ? "neutral" : "success"}>
                        {SOURCE_LABELS[item.source] ?? item.source}
                      </Tag>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="icp-line text-muted">No direct evidence: this segment rests on assumptions.</p>
            )}
          </div>
          <List title="Assumptions to validate" items={icp.assumptions} />
        </div>
      </details>
    </div>
  );
}
