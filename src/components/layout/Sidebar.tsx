
import type { Route } from "../../hooks/useHashRoute";
import Icon from "../ui/Icon";
import type { IconName } from "../ui/Icon";

interface NavItem {
  route: Route;
  label: string;
  icon: IconName;
  count?: number;
}

interface SidebarProps {
  route: Route;
  workspaceName: string;
  isAnonymous: boolean;
  icpCount: number;
  prospectCount: number;
  isOpen: boolean;
  onNavigate: (route: Route) => void;
  onClose: () => void;
}

function Sidebar({
  route,
  workspaceName,
  isAnonymous,
  icpCount,
  prospectCount,
  isOpen,
  onNavigate,
  onClose,
}: SidebarProps) {
  const mainItems: NavItem[] = [
    { route: "dashboard", label: "Dashboard", icon: "dashboard" },
    { route: "business", label: "Business Intelligence", icon: "building" },
    { route: "icps", label: "ICP Discovery", icon: "target", count: icpCount },
    { route: "prospects", label: "Prospect Explorer", icon: "users", count: prospectCount },
  ];

  function renderItem(item: NavItem) {
    const isActive = item.route === route;
    return (
      <li key={item.route}>
        <button
          type="button"
          className={isActive ? "nav-item active" : "nav-item"}
          aria-current={isActive ? "page" : undefined}
          onClick={() => {
            onNavigate(item.route);
            onClose();
          }}
        >
          <Icon name={item.icon} />
          <span className="nav-label">{item.label}</span>
          {item.count !== undefined && item.count > 0 && (
            <span className="nav-count">{item.count}</span>
          )}
        </button>
      </li>
    );
  }

  return (
    <>
      <div className={isOpen ? "sidebar-backdrop visible" : "sidebar-backdrop"} onClick={onClose} />
      <aside className={isOpen ? "sidebar open" : "sidebar"} aria-label="Main navigation">
        <div className="sidebar-brand">
          <span className="brand-mark">G</span>
          <span className="brand-name">GTM Engine</span>
          <button type="button" className="icon-button sidebar-close" onClick={onClose} aria-label="Close menu">
            <Icon name="x" />
          </button>
        </div>

        <nav className="sidebar-nav">
          <p className="nav-section">Workspace</p>
          <ul>{mainItems.map(renderItem)}</ul>

          <p className="nav-section">Account</p>
          <ul>{renderItem({ route: "settings", label: "Settings", icon: "settings" })}</ul>
        </nav>

        <div className="sidebar-footer">
          <span className="avatar">{workspaceName.charAt(0).toUpperCase()}</span>
          <div className="sidebar-footer-text">
            <span className="sidebar-workspace">{workspaceName}</span>
            <span className="sidebar-user">{isAnonymous ? "Anonymous session" : "Signed in"}</span>
          </div>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
