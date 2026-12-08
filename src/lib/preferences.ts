
// Per-browser display preferences (not business data), kept in localStorage.
// Every access is wrapped in try/catch because storage can be blocked.

export type Theme = "system" | "light" | "dark";

const WORKSPACE_NAME_KEY = "gtm.workspaceName";
const THEME_KEY = "gtm.theme";

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore: the preference just won't be remembered.
  }
}

export function getWorkspaceName(): string {
  return read(WORKSPACE_NAME_KEY) || "My Workspace";
}

export function saveWorkspaceName(name: string) {
  write(WORKSPACE_NAME_KEY, name.trim() || "My Workspace");
}

export function getTheme(): Theme {
  const value = read(THEME_KEY);
  return value === "light" || value === "dark" ? value : "system";
}

export function applyTheme(theme: Theme) {
  write(THEME_KEY, theme);
  if (theme === "system") {
    document.documentElement.removeAttribute("data-theme");
  } else {
    document.documentElement.setAttribute("data-theme", theme);
  }
}
