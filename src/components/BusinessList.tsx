
import type { Business } from "../types/business";

interface BusinessListProps {
  businesses: Business[];
  activeBusinessId: string | null;
  onSelect: (business: Business) => void;
  onNew: () => void;
}

// Previously submitted businesses. Click one to reopen its workflow.
function BusinessList({
  businesses,
  activeBusinessId,
  onSelect,
  onNew,
}: BusinessListProps) {
  return (
    <section className="card business-list">
      <div className="section-header">
        <h2>Your Businesses</h2>
        <button type="button" onClick={onNew}>
          + New business
        </button>
      </div>

      {businesses.length === 0 && (
        <p className="muted">No businesses yet. Fill in the form to get started.</p>
      )}

      <ul>
        {businesses.map((business) => (
          <li key={business.id}>
            <button
              type="button"
              className={business.id === activeBusinessId ? "list-item active" : "list-item"}
              onClick={() => onSelect(business)}
            >
              <strong>{business.businessName}</strong>
              <span className="muted">
                {new Date(business.createdAt).toLocaleString()}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default BusinessList;
