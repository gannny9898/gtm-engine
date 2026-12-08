
import Badge from "./ui/Badge";

// A label that makes demo / sample data obvious to the user.
function DemoBadge({ label = "Demo data" }: { label?: string }) {
  return (
    <Badge
      tone="warning"
      icon="flask"
      title="Generated without the AI API or a real data provider"
    >
      {label}
    </Badge>
  );
}

export default DemoBadge;
