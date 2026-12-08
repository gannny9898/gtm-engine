
// A label that makes demo / sample data obvious to the user.
function DemoBadge({ label = "Demo data" }: { label?: string }) {
  return (
    <span className="demo-badge" title="Generated without the AI API or a real data provider">
      {label}
    </span>
  );
}

export default DemoBadge;
