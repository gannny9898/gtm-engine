
import type { ReactNode } from "react";
import Icon from "./Icon";
import type { IconName } from "./Icon";

interface CardProps {
  title?: string;
  description?: string;
  icon?: IconName;
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
}

// A bordered surface with an optional header (title, description, actions).
function Card({ title, description, icon, actions, className, children }: CardProps) {
  return (
    <section className={className ? `card ${className}` : "card"}>
      {(title || actions) && (
        <header className="card-header">
          <div className="card-heading">
            {icon && (
              <span className="card-icon">
                <Icon name={icon} />
              </span>
            )}
            <div>
              {title && <h2 className="card-title">{title}</h2>}
              {description && <p className="card-description">{description}</p>}
            </div>
          </div>
          {actions && <div className="card-actions">{actions}</div>}
        </header>
      )}
      <div className="card-body">{children}</div>
    </section>
  );
}

export default Card;
