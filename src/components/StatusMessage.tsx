
import type { Status } from "../lib/status";
import Icon from "./ui/Icon";

// Shows a loading, success or error message. Renders nothing when idle.
function StatusMessage({ status }: { status: Status }) {
  if (status.type === "idle") return null;

  return (
    <div
      className={`status status-${status.type}`}
      role={status.type === "error" ? "alert" : "status"}
    >
      {status.type === "loading" && <span className="spinner" aria-hidden="true" />}
      {status.type === "success" && <Icon name="checkCircle" />}
      {status.type === "error" && <Icon name="alert" />}
      <span>{status.message}</span>
    </div>
  );
}

export default StatusMessage;
