import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, DebugSnapshot } from "../lib/api";
import { DifficultyBadge } from "../components/DifficultyBadge";
import { HintPanel } from "../components/HintPanel";
import { FlagSubmit } from "../components/FlagSubmit";
import { RequestResponseView } from "../components/RequestResponseView";
import { SolutionPanel } from "../components/SolutionPanel";
import { AuthLoginShell, ApiTesterShell, BlindSignalShell, SecondOrderWizardShell, StorefrontShell, DataConsoleShell, PreferencesShell, HeaderInspectorShell, ContactFormShell } from "../components/LabShells";

export default function LabView() {
  const { id = "" } = useParams();
  const [lab, setLab] = useState<any>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [interaction, setInteraction] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [revealedFlag, setRevealedFlag] = useState<string | null>(null);
  const [revealing, setRevealing] = useState(false);
  const [quickTesterOpen, setQuickTesterOpen] = useState(false);
  const [devViewOpen, setDevViewOpen] = useState(false);
  const [debugSnapshot, setDebugSnapshot] = useState<DebugSnapshot | null>(null);
  const [debugLoading, setDebugLoading] = useState(false);

  useEffect(() => {
    setQuickTesterOpen(false);
    setDevViewOpen(false);
    setDebugSnapshot(null);
    api.getLab(id).then((data) => {
      setLab(data);
      setCompleted(data.progress?.completed ?? false);
      const initial: Record<string, string> = {};
      data.interactionSpec?.fields?.forEach((f: any) => (initial[f.key] = ""));
      setValues(initial);
    });
  }, [id]);

  async function run(actionKey?: string) {
    if (!lab?.interactionSpec) return;
    setLoading(true);
    try {
      const spec = lab.interactionSpec;
      const payload = actionKey
        ? { ...values, [spec.actionFieldKey ?? "action"]: actionKey }
        : values;
      const res = await api.interact(id, spec, payload);
      setInteraction(res);
      setRevealedFlag(null); // any new interaction hides a previously revealed flag until re-confirmed
    } finally {
      setLoading(false);
    }
  }

  async function revealFlag() {
    setRevealing(true);
    try {
      const res = await api.revealFlag(id);
      setRevealedFlag(res.flag);
    } catch {
      // Server 403s if exploitConfirmed isn't actually set — shouldn't
      // normally happen since the button only appears when it is.
      setRevealedFlag(null);
    } finally {
      setRevealing(false);
    }
  }

  async function toggleDevView() {
    const opening = !devViewOpen;
    setDevViewOpen(opening);
    if (opening) {
      setDebugLoading(true);
      try {
        const snapshot = await api.getDebugSnapshot(id);
        setDebugSnapshot(snapshot);
      } finally {
        setDebugLoading(false);
      }
    }
  }

  async function reset() {
    await api.resetLab(id);
    setInteraction(null);
    setDebugSnapshot(null);
    setDevViewOpen(false);
    const cleared: Record<string, string> = {};
    lab?.interactionSpec?.fields?.forEach((f: any) => (cleared[f.key] = ""));
    setValues(cleared);
    const fresh = await api.getLab(id);
    setLab(fresh);
    setCompleted(fresh.progress?.completed ?? false);
  }

  if (!lab) return <div className="max-w-5xl mx-auto px-6 py-8 text-ink-500">Loading…</div>;

  if (lab.status === "planned") {
    return (
      <div className="max-w-5xl mx-auto px-6 py-8">
        <Link to="/" className="text-signal-teal text-sm">
          ← Back to dashboard
        </Link>
        <p className="mt-6 text-ink-300">
          This lab is on the build roadmap but not implemented in this phase yet.
        </p>
      </div>
    );
  }

  const spec = lab.interactionSpec;
  const requestLine = describeRequest(id, spec, values);
  const onFieldChange = (key: string, value: string) => setValues((v) => ({ ...v, [key]: value }));

  function renderShell() {
    const nonActionFields = (spec?.fields ?? []).filter((f: any) => f.key !== (spec?.actionFieldKey ?? "action"));
    const hasActions = !!spec?.actions?.length;
    const category = lab.category as string;

    const persona = spec?.uiPersona;

    // uiPersona is the most precise signal — set per-lab, independent of
    // category, since categories like Fundamentals mix genuinely
    // different contexts (product search vs. a cookie-driven theme
    // picker vs. an availability check) that shouldn't all look the same.
    if (!hasActions && persona === "storefront") {
      return (
        <StorefrontShell
          fields={nonActionFields}
          values={values}
          onChange={onFieldChange}
          onSubmit={() => run()}
          loading={loading}
          interaction={interaction}
        />
      );
    }

    if (!hasActions && persona === "dataConsole") {
      return (
        <DataConsoleShell
          fields={nonActionFields}
          values={values}
          onChange={onFieldChange}
          onSubmit={() => run()}
          loading={loading}
          interaction={interaction}
        />
      );
    }

    if (!hasActions && persona === "preferences") {
      return (
        <PreferencesShell
          fields={nonActionFields}
          values={values}
          onChange={onFieldChange}
          onSubmit={() => run()}
          loading={loading}
          interaction={interaction}
        />
      );
    }

    if (!hasActions && persona === "headerInspector") {
      return (
        <HeaderInspectorShell
          fields={nonActionFields}
          values={values}
          onChange={onFieldChange}
          onSubmit={() => run()}
          loading={loading}
          interaction={interaction}
        />
      );
    }

    if (!hasActions && persona === "contactForm") {
      return (
        <ContactFormShell
          fields={nonActionFields}
          values={values}
          onChange={onFieldChange}
          onSubmit={() => run()}
          loading={loading}
          interaction={interaction}
        />
      );
    }

    // Any multi-step (actions-based) lab gets the wizard shell — the
    // safe-store/vulnerable-reuse pattern looks the same regardless of
    // which category the lab happens to be filed under.
    if (hasActions) {
      return (
        <SecondOrderWizardShell
          fields={nonActionFields}
          values={values}
          onChange={onFieldChange}
          loading={loading}
          interaction={interaction}
          actions={spec.actions}
          onAction={(key) => run(key)}
        />
      );
    }

    // Multi-step (actions-based) labs in other categories always use the
    // generic form, since the specialized shells below don't otherwise
    // have a concept of named steps.
    if (!hasActions && category === "Authentication SQL Injection") {
      return (
        <AuthLoginShell
          fields={nonActionFields}
          values={values}
          onChange={onFieldChange}
          onSubmit={() => run()}
          loading={loading}
          interaction={interaction}
        />
      );
    }

    if (!hasActions && category === "HTTP/API SQL Injection") {
      return (
        <ApiTesterShell
          fields={nonActionFields}
          values={values}
          onChange={onFieldChange}
          onSubmit={() => run()}
          loading={loading}
          interaction={interaction}
          method={spec?.method ?? "POST"}
          path={`/api/labs/${id}/interact`}
        />
      );
    }

    if (!hasActions && category === "Blind SQL Injection") {
      return (
        <BlindSignalShell
          fields={nonActionFields}
          values={values}
          onChange={onFieldChange}
          onSubmit={() => run()}
          loading={loading}
          interaction={interaction}
        />
      );
    }

    // Generic fallback — Fundamentals, UNION, Error-Based, Second-Order,
    // Filter Bypass, Real-World, Advanced, and any multi-step lab.
    return (
      <>
        <div className="space-y-2 mb-4">
          {nonActionFields.map((f: any) => (
            <div key={f.key}>
              <label className="text-xs text-ink-500 block mb-1">
                {f.label}
                <span className="ml-1 text-ink-500/70">({f.location})</span>
              </label>
              <input
                value={values[f.key] ?? ""}
                onChange={(e) => onFieldChange(f.key, e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && run()}
                placeholder={f.placeholder}
                className="w-full bg-surface-950 border border-surface-600 rounded-md px-3 py-2 text-sm font-mono focus:outline-none focus:border-signal-teal"
              />
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-2 mb-4">
          {hasActions ? (
            spec.actions.map((a: any) => (
              <button
                key={a.key}
                onClick={() => run(a.key)}
                disabled={loading}
                className="btn-primary text-sm disabled:opacity-50"
              >
                {loading ? "Running…" : a.label}
              </button>
            ))
          ) : (
            <button onClick={() => run()} disabled={loading} className="btn-primary text-sm disabled:opacity-50">
              {loading ? "Running…" : "Submit"}
            </button>
          )}
        </div>

        {interaction && (
          <RequestResponseView
            requestLine={requestLine}
            executedQuery={devViewOpen ? interaction.executedQuery : undefined}
            responseBody={interaction.result}
            error={interaction.error}
          />
        )}
        {interaction && !devViewOpen && interaction.executedQuery && (
          <button onClick={toggleDevView} className="text-xs text-ink-500 hover:text-ink-300 mt-2">
            Show executed query (developer view)
          </button>
        )}
      </>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-8">
      <Link to="/" className="text-signal-teal text-sm">
        ← Back to dashboard
      </Link>

      <header className="mt-4 mb-6">
        <div className="flex items-center gap-3 mb-2">
          <h1 className="text-xl font-bold">{lab.title}</h1>
          <DifficultyBadge difficulty={lab.difficulty} />
          {completed && <span className="text-signal-green text-xs font-medium">✓ Completed</span>}
        </div>
        <p className="text-ink-500 text-sm">
          {lab.category} · {lab.inputContext} · {lab.xp} XP
        </p>
      </header>

      <div className="panel p-4 mb-6">
        <h2 className="text-sm font-semibold mb-2 text-ink-100">Objective</h2>
        <p className="text-sm text-ink-300">{lab.objective}</p>
        {lab.description && <p className="text-sm text-ink-500 mt-2">{lab.description}</p>}
      </div>

      {lab.targetRoute && (
        <div className="panel p-4 mb-6 border-signal-teal/40">
          <h2 className="text-sm font-semibold mb-1 text-ink-100">Target application</h2>
          <p className="text-sm text-ink-500 mb-3">
            {lab.targetRoute.appLabel} — {lab.targetRoute.featureLabel}. This is the real, believable app the lab
            is actually testing: ordinary HTML pages and JSON APIs over plain HTTP, no dependency on this
            training UI. Explore it in your browser, or capture and modify its requests directly in Burp
            Repeater or curl.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href={lab.targetRoute.path.includes(":") ? lab.targetRoute.path.replace(":id", "1") : lab.targetRoute.path}
              target="_blank"
              rel="noreferrer"
              className="btn-primary text-sm"
            >
              Open target application ↗
            </a>
            <code className="text-xs text-ink-500">
              {lab.targetRoute.method} {lab.targetRoute.path}
              {lab.targetRoute.secondStep ? ` → ${lab.targetRoute.secondStep.method} ${lab.targetRoute.secondStep.path}` : ""}
            </code>
          </div>
          {lab.targetRoute.secondStep && (
            <p className="text-xs text-ink-500 mt-2">
              Multi-step lab: submit the first request above, then separately visit{" "}
              <code>{lab.targetRoute.secondStep.path}</code> ({lab.targetRoute.secondStep.featureLabel}) to trigger
              the vulnerable reuse.
            </p>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="panel p-4">
            <button
              onClick={() => setQuickTesterOpen((v) => !v)}
              className="flex items-center justify-between w-full text-left"
            >
              <span>
                <h2 className="text-sm font-semibold text-ink-100 inline">Quick tester</h2>
                <span className="ml-2 text-xs text-ink-500">
                  (internal / legacy — talks to the lab engine directly, not the real target app)
                </span>
              </span>
              <span className="text-xs text-ink-500">{quickTesterOpen ? "Hide ▲" : "Show ▼"}</span>
            </button>
            <p className="text-xs text-ink-500 mt-1">
              Optional convenience tool for testing payloads in-page without leaving the training UI. Not required
              — everything here can also be done against the target application above via curl or Burp.
            </p>

            {quickTesterOpen && (
              <div className="mt-4">
                {renderShell()}

                <button onClick={reset} className="btn-secondary text-xs mt-3">
                  Reset lab
                </button>

                {interaction?.exploited && (
                  <div className="mt-4 p-3 rounded-md bg-signal-green/10 border border-signal-green/40">
                    <p className="text-signal-green text-sm font-medium">✓ Exploitation confirmed.</p>
                    {!revealedFlag ? (
                      <button
                        onClick={revealFlag}
                        disabled={revealing}
                        className="btn-secondary text-xs mt-2 disabled:opacity-50"
                      >
                        {revealing ? "Revealing…" : "Reveal my flag"}
                      </button>
                    ) : (
                      <>
                        <p className="text-signal-green text-xs mt-2">Copy this into the submission box:</p>
                        <pre className="font-mono text-signal-green text-sm mt-1">{revealedFlag}</pre>
                      </>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="panel p-4">
            <button onClick={toggleDevView} className="flex items-center justify-between w-full text-left">
              <span>
                <h2 className="text-sm font-semibold text-ink-100 inline">Developer / Lab Debug View</h2>
                <span className="ml-2 text-xs text-ink-500">
                  (opt-in — shows the real request/response and executed SQL from your last hit on the target app)
                </span>
              </span>
              <span className="text-xs text-ink-500">{devViewOpen ? "Hide ▲" : "Reveal ▼"}</span>
            </button>

            {devViewOpen && (
              <div className="mt-4">
                {debugLoading && <p className="text-xs text-ink-500">Loading…</p>}
                {!debugLoading && !debugSnapshot && (
                  <p className="text-xs text-ink-500">
                    No requests captured yet — interact with the target application above first (browser, curl, or
                    Burp all work).
                  </p>
                )}
                {!debugLoading && debugSnapshot && (
                  <div className="grid gap-3">
                    <div>
                      <p className="text-xs text-ink-500 mb-1 uppercase tracking-wide">Raw request</p>
                      <pre className="code-panel text-ink-300 max-h-48 overflow-y-auto">
                        {`${debugSnapshot.request.method} ${debugSnapshot.request.path}\n` +
                          (Object.keys(debugSnapshot.request.cookies).length
                            ? `Cookie: ${Object.entries(debugSnapshot.request.cookies)
                                .map(([k, v]) => `${k}=${v}`)
                                .join("; ")}\n`
                            : "") +
                          Object.entries(debugSnapshot.request.headers)
                            .filter(([k]) => !["host"].includes(k.toLowerCase()))
                            .map(([k, v]) => `${k}: ${v}`)
                            .join("\n") +
                          (debugSnapshot.request.body && Object.keys(debugSnapshot.request.body as any).length
                            ? `\n\n${JSON.stringify(debugSnapshot.request.body, null, 2)}`
                            : "")}
                      </pre>
                    </div>
                    <div>
                      <p className="text-xs text-ink-500 mb-1 uppercase tracking-wide">Executed SQL query</p>
                      <pre className="code-panel text-signal-blue max-h-32 overflow-y-auto">
                        {debugSnapshot.response.executedQuery ?? "(not captured for this request)"}
                      </pre>
                    </div>
                    <div>
                      <p className="text-xs text-ink-500 mb-1 uppercase tracking-wide">
                        Response — HTTP {debugSnapshot.response.status}
                      </p>
                      <pre
                        className={`code-panel max-h-48 overflow-y-auto ${
                          debugSnapshot.response.error ? "text-signal-red" : "text-ink-100"
                        }`}
                      >
                        {debugSnapshot.response.error ?? JSON.stringify(debugSnapshot.response.result, null, 2)}
                      </pre>
                    </div>
                    <p className={`text-xs font-medium ${debugSnapshot.exploited ? "text-signal-green" : "text-ink-500"}`}>
                      {debugSnapshot.exploited ? "✓ This request satisfied the exploit condition." : "Exploit condition not yet met."}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          <SolutionPanel labId={id} unlocked={completed} />
        </div>

        <div className="space-y-4">
          <HintPanel labId={id} totalHints={lab.totalHints} />
          <FlagSubmit labId={id} onSolved={() => setCompleted(true)} />
        </div>
      </div>
    </div>
  );
}

function describeRequest(id: string, spec: any, values: Record<string, string>): string {
  if (!spec) return "";
  const queryFields = spec.fields.filter((f: any) => f.location === "query");
  const qs = queryFields.map((f: any) => `${f.key}=${encodeURIComponent(values[f.key] ?? "")}`).join("&");
  const path = `/api/labs/${id}/interact${qs ? `?${qs}` : ""}`;
  const otherLocations = spec.fields
    .filter((f: any) => f.location !== "query")
    .map((f: any) => `${f.location}: ${f.key}=${values[f.key] ?? ""}`)
    .join(", ");
  return `${spec.method} ${path}${otherLocations ? `\n(${otherLocations})` : ""}`;
}
