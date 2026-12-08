
// The state of an async action, shown to the user by <StatusMessage />.
export type Status =
  | { type: "idle" }
  | { type: "loading"; message: string }
  | { type: "success"; message: string }
  | { type: "error"; message: string };

export const idle: Status = { type: "idle" };

export function errorStatus(error: unknown): Status {
  return {
    type: "error",
    message: error instanceof Error ? error.message : "Something went wrong.",
  };
}
