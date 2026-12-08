
import { Fragment, useState } from "react";
import type { SavedIcp } from "../types/icp";
import type { SavedProspect } from "../types/prospect";
import DemoBadge from "./DemoBadge";
import Badge from "./ui/Badge";
import Button from "./ui/Button";
import EmptyState from "./ui/EmptyState";
import Icon from "./ui/Icon";
import ScoreMeter from "./ui/ScoreMeter";

interface ProspectTableProps {
  prospects: SavedProspect[];
  icps: SavedIcp[];
}

type SourceFilter = "all" | "demo" | "verified";

function matchesSearch(prospect: SavedProspect, search: string) {
  if (!search) return true;
  const haystack = [
    prospect.companyName,
    prospect.industry,
    prospect.location,
    prospect.contactName,
    prospect.jobTitle,
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(search.toLowerCase());
}

function ProspectTable({ prospects, icps }: ProspectTableProps) {
  const [search, setSearch] = useState("");
  const [icpFilter, setIcpFilter] = useState("all");
  const [minScore, setMinScore] = useState(0);
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const icpNames = new Map(icps.map((icp) => [icp.id, icp.name]));

  const filtered = prospects.filter(
    (prospect) =>
      matchesSearch(prospect, search.trim()) &&
      (icpFilter === "all" || prospect.matchedIcpId === icpFilter) &&
      prospect.matchScore >= minScore &&
      (sourceFilter === "all" ||
        (sourceFilter === "demo" ? prospect.isDemo : !prospect.isDemo))
  );

  const hasFilters = search !== "" || icpFilter !== "all" || minScore > 0 || sourceFilter !== "all";

  function clearFilters() {
    setSearch("");
    setIcpFilter("all");
    setMinScore(0);
    setSourceFilter("all");
  }

  return (
    <div className="card table-card">
      <div className="table-toolbar">
        <label className="search-input">
          <Icon name="search" />
          <span className="sr-only">Search prospects</span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search company, contact, industry or location"
          />
        </label>

        <div className="filters">
          <label className="select-filter">
            <span className="sr-only">Filter by ICP</span>
            <select value={icpFilter} onChange={(e) => setIcpFilter(e.target.value)}>
              <option value="all">All ICPs</option>
              {icps.map((icp) => (
                <option key={icp.id} value={icp.id}>
                  {icp.name}
                </option>
              ))}
            </select>
          </label>

          <label className="select-filter">
            <span className="sr-only">Minimum match score</span>
            <select value={minScore} onChange={(e) => setMinScore(Number(e.target.value))}>
              <option value={0}>Any score</option>
              <option value={60}>60%+ match</option>
              <option value={80}>80%+ match</option>
              <option value={90}>90%+ match</option>
            </select>
          </label>

          <label className="select-filter">
            <span className="sr-only">Data source</span>
            <select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value as SourceFilter)}>
              <option value="all">All sources</option>
              <option value="demo">Demo only</option>
              <option value="verified">Provider data only</option>
            </select>
          </label>

          {hasFilters && (
            <Button size="sm" variant="ghost" icon="x" onClick={clearFilters}>
              Clear
            </Button>
          )}
        </div>
      </div>

      <p className="table-meta">
        Showing <strong>{filtered.length}</strong> of {prospects.length} prospects · click a row
        to see why it matches
      </p>

      {filtered.length === 0 ? (
        <EmptyState
          icon="filter"
          title="No prospects match these filters"
          description="Try a different search term or clear the filters."
          action={<Button size="sm" onClick={clearFilters}>Clear filters</Button>}
        />
      ) : (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Company</th>
                <th scope="col">Industry</th>
                <th scope="col">Location</th>
                <th scope="col">Contact</th>
                <th scope="col">ICP</th>
                <th scope="col">Match</th>
                <th scope="col">Source</th>
                <th scope="col"><span className="sr-only">Details</span></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((prospect) => {
                const isExpanded = expandedId === prospect.id;
                const toggle = () => setExpandedId(isExpanded ? null : prospect.id);

                return (
                  <Fragment key={prospect.id}>
                    <tr className={isExpanded ? "row expanded" : "row"} onClick={toggle}>
                      <td>
                        <div className="cell-primary">{prospect.companyName}</div>
                        <div className="cell-secondary">
                          {prospect.website || "No website"}
                          {prospect.employeeCount !== null && ` · ${prospect.employeeCount} employees`}
                        </div>
                      </td>
                      <td>{prospect.industry}</td>
                      <td>
                        <span className="cell-with-icon">
                          <Icon name="mapPin" size={14} />
                          {prospect.location}
                        </span>
                      </td>
                      <td>
                        <div className="cell-primary">{prospect.contactName}</div>
                        <div className="cell-secondary">{prospect.jobTitle}</div>
                        {prospect.email && <div className="cell-secondary">{prospect.email}</div>}
                      </td>
                      <td className="cell-icp">{icpNames.get(prospect.matchedIcpId) ?? "—"}</td>
                      <td className="cell-score">
                        <ScoreMeter score={prospect.matchScore} compact />
                      </td>
                      <td>
                        {prospect.isDemo ? (
                          <DemoBadge label="Demo" />
                        ) : (
                          <Badge tone="success" icon="database">{prospect.source}</Badge>
                        )}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="icon-button"
                          aria-expanded={isExpanded}
                          aria-label={`${isExpanded ? "Hide" : "Show"} match reasons for ${prospect.companyName}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggle();
                          }}
                        >
                          <Icon name={isExpanded ? "chevronDown" : "chevronRight"} />
                        </button>
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr className="row-details">
                        <td colSpan={8}>
                          <p className="details-heading">Why this prospect matches</p>
                          <ul className="reason-list">
                            {prospect.matchReason.map((reason) => (
                              <li key={reason}>
                                <Icon name="check" size={14} />
                                {reason}
                              </li>
                            ))}
                          </ul>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default ProspectTable;
