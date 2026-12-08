
import Icon from "./Icon";
import type { IconName } from "./Icon";

interface StatCardProps {
  label: string;
  value: number | null;
  icon: IconName;
  hint?: string;
}

// A single dashboard number. Shows "—" while loading (null).
function StatCard({ label, value, icon, hint }: StatCardProps) {
  return (
    <div className="stat-card">
      <div className="stat-card-top">
        <span className="stat-label">{label}</span>
        <span className="stat-icon">
          <Icon name={icon} />
        </span>
      </div>
      <p className="stat-value">{value === null ? "—" : value.toLocaleString()}</p>
      {hint && <p className="stat-hint">{hint}</p>}
    </div>
  );
}

export default StatCard;
