
import type { Status } from "../lib/status";

// Shows a loading, success or error message. Renders nothing when idle.
function StatusMessage({ status }: { status: Status }) {
  if (status.type === "idle") return null;

  return (
    <p
      className={`status status-${status.type}`}
      role={status.type === "error" ? "alert" : "status"}
    >
      {status.type === "loading" && <span className="spinner" aria-hidden="true" />}
      {status.message}
    </p>
  );
}

export default StatusMessage;
