
import type { Business } from "../types/business";
import Card from "./ui/Card";
import Icon from "./ui/Icon";

interface BusinessListProps {
  businesses: Business[];
  activeBusinessId: string | null;
  onSelect: (business: Business) => void;
}

// Previously submitted businesses. Click one to reopen its workflow.
function BusinessList({ businesses, activeBusinessId, onSelect }: BusinessListProps) {
  return (
    <Card title="Your Businesses" description={`${businesses.length} saved`}>
      {businesses.length === 0 ? (
        <p className="text-muted">No businesses yet. Fill in the form to get started.</p>
      ) : (
        <ul className="business-list">
          {businesses.map((business) => (
            <li key={business.id}>
              <button
                type="button"
                className={business.id === activeBusinessId ? "list-row active" : "list-row"}
                onClick={() => onSelect(business)}
              >
                <span className="avatar avatar-sm">{business.businessName.charAt(0).toUpperCase()}</span>
                <span className="list-row-text">
                  <strong>{business.businessName}</strong>
                  <span className="text-muted">{new Date(business.createdAt).toLocaleDateString()}</span>
                </span>
                <Icon name="chevronRight" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default BusinessList;
