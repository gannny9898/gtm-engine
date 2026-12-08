
import type { Business } from "../types/business";

interface BusinessSummaryProps {
  business: Business;
  isBusy: boolean;
  onReanalyze: () => void;
}

// Read-only view of a saved business.
function BusinessSummary({ business, isBusy, onReanalyze }: BusinessSummaryProps) {
  const details = [
    ["Business Type", business.businessType],
    ["Website", business.website],
    ["Problem", business.problem],
    ["Solution", business.solution],
    ["Target Geography", business.targetGeography],
    ["Business Model", business.businessModel],
    ["Industries", business.industries],
    ["Average Deal Size", business.averageDealSize],
    ["Existing Customers", business.existingCustomers],
    ["Competitors", business.competitors],
  ];

  return (
    <section className="card">
      <div className="section-header">
        <h2>{business.businessName}</h2>
        <button type="button" onClick={onReanalyze} disabled={isBusy}>
          Re-run analysis
        </button>
      </div>

      <dl className="details">
        {details
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
      </dl>
    </section>
  );
}

export default BusinessSummary;
