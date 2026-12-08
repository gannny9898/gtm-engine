
// A row of small tags, e.g. industries or buyer personas.
function ChipList({ items, emptyText = "—" }: { items: string[]; emptyText?: string }) {
  if (items.length === 0) {
    return <span className="text-muted">{emptyText}</span>;
  }

  return (
    <ul className="chip-list">
      {items.map((item) => (
        <li key={item} className="chip">
          {item}
        </li>
      ))}
    </ul>
  );
}

export default ChipList;
