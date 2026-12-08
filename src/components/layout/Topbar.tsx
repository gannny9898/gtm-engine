
import type { Business } from "../../types/business";
import Button from "../ui/Button";
import Icon from "../ui/Icon";

interface TopbarProps {
  pageTitle: string;
  businesses: Business[];
  activeBusinessId: string | null;
  onOpenMenu: () => void;
  onSelectBusiness: (businessId: string) => void;
  onNewBusiness: () => void;
}

const NEW_BUSINESS = "__new__";

function Topbar({
  pageTitle,
  businesses,
  activeBusinessId,
  onOpenMenu,
  onSelectBusiness,
  onNewBusiness,
}: TopbarProps) {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <button type="button" className="icon-button menu-button" onClick={onOpenMenu} aria-label="Open menu">
          <Icon name="menu" />
        </button>
        <span className="topbar-title">{pageTitle}</span>
      </div>

      <div className="topbar-right">
        {businesses.length > 0 && (
          <label className="business-switcher">
            <Icon name="building" />
            <span className="sr-only">Active business</span>
            <select
              value={activeBusinessId ?? NEW_BUSINESS}
              onChange={(e) =>
                e.target.value === NEW_BUSINESS
                  ? onNewBusiness()
                  : onSelectBusiness(e.target.value)
              }
            >
              {!activeBusinessId && <option value={NEW_BUSINESS}>New business…</option>}
              {businesses.map((business) => (
                <option key={business.id} value={business.id}>
                  {business.businessName}
                </option>
              ))}
            </select>
            <Icon name="chevronDown" className="switcher-chevron" />
          </label>
        )}
        <Button variant="primary" size="sm" icon="plus" onClick={onNewBusiness} aria-label="New business">
          <span className="hide-mobile">New business</span>
        </Button>
      </div>
    </header>
  );
}

export default Topbar;
