
import type { Business } from "../types/business";
import Button from "./ui/Button";
import Card from "./ui/Card";

interface BusinessSummaryProps {
  business: Business;
  isBusy: boolean;
  onReanalyze: () => void;
}

// Read-only view of a saved business.
function BusinessSummary({ business, isBusy, onReanalyze }: BusinessSummaryProps) {
  const details = [
    ["Business Type", business.businessType],
    ["Business Model", business.businessModel],
    ["Target Geography", business.targetGeography],
    ["Industries", business.industries],
    ["Website", business.website],
    ["Average Deal Size", business.averageDealSize],
    ["Problem", business.problem],
    ["Solution", business.solution],
    ["Existing Customers", business.existingCustomers],
    ["Competitors", business.competitors],
  ];

  return (
    <Card
      icon="building"
      title={business.businessName}
      description={`Added ${new Date(business.createdAt).toLocaleDateString()}`}
      actions={
        <Button size="sm" icon="refresh" onClick={onReanalyze} disabled={isBusy}>
          Re-run analysis
        </Button>
      }
    >
      <dl className="details-grid">
        {details
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label} className={value.length > 60 ? "detail detail-wide" : "detail"}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
      </dl>
    </Card>
  );
}

export default BusinessSummary;
