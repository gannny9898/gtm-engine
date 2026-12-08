
interface ScoreMeterProps {
  score: number;
  label?: string;
  compact?: boolean;
}

// A 0–100 score with a small bar. Colour shows strength of the score.
function ScoreMeter({ score, label, compact = false }: ScoreMeterProps) {
  const value = Math.max(0, Math.min(100, Math.round(score)));
  const level = value >= 80 ? "high" : value >= 60 ? "medium" : "low";

  return (
    <div className={`score-meter score-${level}${compact ? " score-compact" : ""}`}>
      {label && <span className="score-label">{label}</span>}
      <div
        className="score-track"
        role="meter"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        aria-label={label ?? "Score"}
      >
        <div className="score-fill" style={{ width: `${value}%` }} />
      </div>
      <span className="score-value">{value}%</span>
    </div>
  );
}

export default ScoreMeter;
