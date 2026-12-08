
import type { ReactNode } from "react";
import Icon from "./Icon";
import type { IconName } from "./Icon";

interface BadgeProps {
  tone?: "neutral" | "accent" | "success" | "warning" | "danger";
  icon?: IconName;
  title?: string;
  children: ReactNode;
}

function Badge({ tone = "neutral", icon, title, children }: BadgeProps) {
  return (
    <span className={`badge badge-${tone}`} title={title}>
      {icon && <Icon name={icon} size={12} />}
      {children}
    </span>
  );
}

export default Badge;
