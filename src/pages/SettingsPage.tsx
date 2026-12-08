
import { useState } from "react";
import type { FormEvent } from "react";
import StatusMessage from "../components/StatusMessage";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import PageHeader from "../components/ui/PageHeader";
import type { GtmWorkspace } from "../hooks/useGtmWorkspace";
import { applyTheme, getTheme, saveWorkspaceName } from "../lib/preferences";
import type { Theme } from "../lib/preferences";
import { errorStatus, idle } from "../lib/status";
import type { Status } from "../lib/status";
import { signOut } from "../services/authService";

interface SettingsPageProps {
  workspace: GtmWorkspace;
  workspaceName: string;
  onWorkspaceNameChange: (name: string) => void;
}

const themes: { value: Theme; label: string }[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

function SettingsPage({ workspace, workspaceName, onWorkspaceNameChange }: SettingsPageProps) {
  const { user } = workspace;
  const [nameDraft, setNameDraft] = useState(workspaceName);
  const [theme, setTheme] = useState<Theme>(getTheme);
  const [status, setStatus] = useState<Status>(idle);

  const projectHost = new URL(import.meta.env.VITE_SUPABASE_URL).host;

  function handleSaveName(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    saveWorkspaceName(nameDraft);
    onWorkspaceNameChange(nameDraft.trim() || "My Workspace");
    setStatus({ type: "success", message: "Workspace name saved on this device." });
  }

  function handleThemeChange(next: Theme) {
    setTheme(next);
    applyTheme(next);
  }

  async function handleSignOut() {
    const confirmed = window.confirm(
      "Sign out of this anonymous workspace? Your saved businesses stay in the database, but this browser will start a new, empty workspace and cannot reopen them."
    );
    if (!confirmed) return;

    try {
      await signOut();
      window.location.href = window.location.pathname;
    } catch (error) {
      setStatus(errorStatus(error));
    }
  }

  return (
    <div className="page page-narrow">
      <PageHeader title="Settings" description="Workspace preferences and account details." />

      <StatusMessage status={status} />

      <Card icon="briefcase" title="Workspace" description="Shown in the sidebar. Stored on this device.">
        <form className="inline-form" onSubmit={handleSaveName}>
          <div className="field">
            <label htmlFor="workspaceName">Workspace name</label>
            <input
              id="workspaceName"
              value={nameDraft}
              maxLength={40}
              onChange={(e) => setNameDraft(e.target.value)}
            />
          </div>
          <Button type="submit" variant="primary" disabled={nameDraft.trim() === workspaceName}>
            Save
          </Button>
        </form>
      </Card>

      <Card icon="sun" title="Appearance" description="Choose a colour theme.">
        <div className="segmented" role="radiogroup" aria-label="Theme">
          {themes.map((option) => (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={theme === option.value}
              className={theme === option.value ? "segment active" : "segment"}
              onClick={() => handleThemeChange(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </Card>

      <Card icon="user" title="Account" description="Your session and where your data is stored.">
        <dl className="settings-list">
          <div>
            <dt>Session type</dt>
            <dd>
              {user?.is_anonymous ? (
                <Badge tone="neutral" icon="shield">Anonymous</Badge>
              ) : (
                <Badge tone="success" icon="user">{user?.email ?? "Signed in"}</Badge>
              )}
            </dd>
          </div>
          <div>
            <dt>User ID</dt>
            <dd className="mono">{user?.id ?? "—"}</dd>
          </div>
          <div>
            <dt>Created</dt>
            <dd>{user?.created_at ? new Date(user.created_at).toLocaleString() : "—"}</dd>
          </div>
          <div>
            <dt>Supabase project</dt>
            <dd className="mono">{projectHost}</dd>
          </div>
          <div>
            <dt>Data access</dt>
            <dd>Row Level Security: only this account can read or change its data.</dd>
          </div>
        </dl>
      </Card>

      <Card icon="database" title="Integrations" description="Where analysis and prospect data come from.">
        <dl className="settings-list">
          <div>
            <dt>AI analysis &amp; ICPs</dt>
            <dd>OpenAI via Supabase Edge Functions (falls back to labelled demo output)</dd>
          </div>
          <div>
            <dt>Apollo</dt>
            <dd><Badge tone="neutral">Not connected</Badge></dd>
          </div>
          <div>
            <dt>Clay</dt>
            <dd><Badge tone="neutral">Not connected</Badge></dd>
          </div>
        </dl>
      </Card>

      <Card icon="logout" title="Sign out" description="Start over with a new, empty workspace in this browser." className="card-danger">
        <Button variant="danger" icon="logout" onClick={handleSignOut}>
          Sign out
        </Button>
      </Card>
    </div>
  );
}

export default SettingsPage;
