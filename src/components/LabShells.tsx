import { useState } from "react";

type Field = { key: string; label: string; location: string; placeholder?: string };

interface CommonProps {
  fields: Field[];
  values: Record<string, string>;
  onChange: (key: string, value: string) => void;
  onSubmit: () => void;
  loading: boolean;
  interaction: any;
}

/* ------------------------------------------------------------------ */
/* Authentication SQL Injection — realistic login card                */
/* ------------------------------------------------------------------ */
export function AuthLoginShell({ fields, values, onChange, onSubmit, loading, interaction }: CommonProps) {
  const [showRaw, setShowRaw] = useState(false);
  const visibleFields = fields.filter((f) => f.location !== "cookie" && f.location !== "header");

  return (
    <div>
      <div className="max-w-sm mx-auto panel p-6 bg-surface-800 border-surface-600">
        <div className="text-center mb-5">
          <div className="w-10 h-10 rounded-full bg-signal-blue/15 border border-signal-blue/40 flex items-center justify-center mx-auto mb-3 text-signal-blue">
            🔒
          </div>
          <h3 className="font-semibold text-ink-100">Sign in</h3>
          <p className="text-xs text-ink-500 mt-1">Internal portal access</p>
        </div>

        <div className="space-y-3">
          {visibleFields.map((f) => (
            <div key={f.key}>
              <label className="text-xs text-ink-500 block mb-1">{f.label}</label>
              <input
                type={f.key.toLowerCase().includes("password") ? "password" : "text"}
                value={values[f.key] ?? ""}
                onChange={(e) => onChange(f.key, e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && onSubmit()}
                placeholder={f.placeholder}
                className="w-full bg-surface-950 border border-surface-600 rounded-md px-3 py-2 text-sm font-mono focus:outline-none focus:border-signal-blue"
              />
            </div>
          ))}
        </div>

        <button
          onClick={onSubmit}
          disabled={loading}
          className="w-full mt-4 bg-signal-blue text-surface-950 font-medium py-2 rounded-md hover:brightness-110 transition disabled:opacity-50 text-sm"
        >
          {loading ? "Signing in…" : "Sign in"}
        </button>

        {interaction && (
          <div className="mt-4 pt-4 border-t border-surface-700">
            {(() => {
              const res = interaction.result;
              // Some auth labs (e.g. a login step followed by a nested
              // permission check) return { error } or { ..., someArray }
              // rather than a bare array/top-level error — check both
              // shapes so status reporting is accurate either way.
              const nestedError = res && typeof res === "object" && !Array.isArray(res) ? res.error : null;
              const arrayResult: any[] | null = Array.isArray(res)
                ? res
                : res && typeof res === "object"
                ? (Object.values(res).find((v) => Array.isArray(v)) as any[] | undefined) ?? null
                : null;

              if (interaction.error || nestedError) {
                return <p className="text-signal-red text-xs text-center">Sign-in failed: {interaction.error ?? nestedError}</p>;
              }
              if (arrayResult && arrayResult.length > 0) {
                return (
                  <p className="text-signal-green text-xs text-center">
                    ✓ Access granted — {arrayResult.length} matching record{arrayResult.length !== 1 ? "s" : ""}
                  </p>
                );
              }
              return <p className="text-ink-500 text-xs text-center">Access denied.</p>;
            })()}
          </div>
        )}
      </div>

      {interaction && (
        <button onClick={() => setShowRaw((s) => !s)} className="text-xs text-ink-500 hover:text-ink-300 mt-3 block mx-auto">
          {showRaw ? "Hide" : "Show"} raw request/response (developer view)
        </button>
      )}
      {showRaw && interaction && <RawDump interaction={interaction} />}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* HTTP/API SQL Injection — Postman-style request/response tester     */
/* ------------------------------------------------------------------ */
export function ApiTesterShell({
  fields,
  values,
  onChange,
  onSubmit,
  loading,
  interaction,
  method,
  path,
}: CommonProps & { method: string; path: string }) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <span className="text-xs font-mono font-bold px-2 py-1 rounded bg-signal-blue/15 text-signal-blue border border-signal-blue/40">
          {method}
        </span>
        <code className="text-xs font-mono text-ink-300 flex-1 truncate">{path}</code>
        <button onClick={onSubmit} disabled={loading} className="btn-primary text-xs px-3 py-1.5 disabled:opacity-50">
          {loading ? "Sending…" : "Send"}
        </button>
      </div>

      <p className="text-xs text-ink-500 uppercase tracking-wide mb-1">Body</p>
      <div className="code-panel space-y-2 mb-4">
        {fields.map((f) => (
          <div key={f.key} className="flex items-center gap-2">
            <span className="text-signal-blue text-xs shrink-0">{f.key}:</span>
            <input
              value={values[f.key] ?? ""}
              onChange={(e) => onChange(f.key, e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && onSubmit()}
              placeholder={f.placeholder}
              className="flex-1 bg-transparent text-ink-100 text-sm font-mono focus:outline-none border-b border-transparent focus:border-signal-teal"
            />
          </div>
        ))}
      </div>

      {interaction && (
        <div>
          <p className="text-xs text-ink-500 uppercase tracking-wide mb-1">Response</p>
          <pre className={`code-panel max-h-64 overflow-y-auto ${interaction.error ? "text-signal-red" : "text-ink-100"}`}>
            {interaction.error ?? JSON.stringify(interaction.result, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Blind SQL Injection — minimal, signal-only view                    */
/* ------------------------------------------------------------------ */
export function BlindSignalShell({ fields, values, onChange, onSubmit, loading, interaction }: CommonProps) {
  const [showRaw, setShowRaw] = useState(false);

  return (
    <div>
      <div className="space-y-2 mb-4">
        {fields.map((f) => (
          <div key={f.key}>
            <label className="text-xs text-ink-500 block mb-1">{f.label}</label>
            <input
              value={values[f.key] ?? ""}
              onChange={(e) => onChange(f.key, e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && onSubmit()}
              placeholder={f.placeholder}
              className="w-full bg-surface-950 border border-surface-600 rounded-md px-3 py-2 text-sm font-mono focus:outline-none focus:border-signal-teal"
            />
          </div>
        ))}
      </div>

      <button onClick={onSubmit} disabled={loading} className="btn-primary text-sm disabled:opacity-50 mb-4">
        {loading ? "Checking…" : "Check"}
      </button>

      {interaction && (
        <div className="panel p-5 bg-surface-950 border-surface-700 text-center mb-3">
          <p className="text-xs text-ink-500 uppercase tracking-wide mb-2">Only signal available</p>
          <SignalDisplay result={interaction.result} error={interaction.error} />
        </div>
      )}

      {interaction && (
        <button onClick={() => setShowRaw((s) => !s)} className="text-xs text-ink-500 hover:text-ink-300">
          {showRaw ? "Hide" : "Show"} raw response (developer view)
        </button>
      )}
      {showRaw && interaction && <RawDump interaction={interaction} />}
    </div>
  );
}

function SignalDisplay({ result, error }: { result: any; error?: string }) {
  if (error) return <p className="text-signal-red text-sm">{error}</p>;
  if (result && typeof result === "object" && !Array.isArray(result)) {
    const entries = Object.entries(result);
    if (entries.length === 1) {
      const [key, val] = entries[0];
      const boolLike = typeof val === "boolean";
      return (
        <p
          className={`text-2xl font-mono font-bold ${
            boolLike ? (val ? "text-signal-green" : "text-signal-red") : "text-ink-100"
          }`}
        >
          {String(val)}
          <span className="block text-xs font-normal text-ink-500 mt-1">{key}</span>
        </p>
      );
    }
    return (
      <div className="space-y-1">
        {entries.map(([k, v]) => (
          <p key={k} className="text-sm font-mono text-ink-100">
            <span className="text-ink-500">{k}:</span> {String(v)}
          </p>
        ))}
      </div>
    );
  }
  return <p className="text-sm font-mono text-ink-100">{JSON.stringify(result)}</p>;
}

/* ------------------------------------------------------------------ */
/* Second-Order SQL Injection — two-step wizard                       */
/* ------------------------------------------------------------------ */
export function SecondOrderWizardShell({
  fields,
  values,
  onChange,
  loading,
  interaction,
  actions,
  onAction,
}: {
  fields: Field[];
  values: Record<string, string>;
  onChange: (key: string, value: string) => void;
  loading: boolean;
  interaction: any;
  actions: { key: string; label: string }[];
  onAction: (key: string) => void;
}) {
  const [lastAction, setLastAction] = useState<string | null>(null);
  const step1 = actions[0];
  const step2 = actions[1];

  function run(key: string) {
    setLastAction(key);
    onAction(key);
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-3 items-stretch">
      <div className="panel p-4 bg-surface-800 border-surface-600">
        <div className="flex items-center gap-2 mb-3">
          <span className="w-5 h-5 rounded-full bg-signal-blue/20 text-signal-blue text-xs flex items-center justify-center font-bold shrink-0">
            1
          </span>
          <p className="text-sm font-medium text-ink-100">Store data (safe)</p>
        </div>
        <div className="space-y-2 mb-3">
          {fields.map((f) => (
            <div key={f.key}>
              <label className="text-xs text-ink-500 block mb-1">{f.label}</label>
              <input
                value={values[f.key] ?? ""}
                onChange={(e) => onChange(f.key, e.target.value)}
                placeholder={f.placeholder}
                className="w-full bg-surface-950 border border-surface-600 rounded-md px-3 py-2 text-sm font-mono focus:outline-none focus:border-signal-teal"
              />
            </div>
          ))}
        </div>
        {step1 && (
          <button
            onClick={() => run(step1.key)}
            disabled={loading}
            className="btn-secondary text-xs w-full disabled:opacity-50"
          >
            {loading && lastAction === step1.key ? "Saving…" : step1.label.replace(/^\d+\.\s*/, "")}
          </button>
        )}
        {lastAction === step1?.key && interaction && (
          <p className="text-signal-green text-xs mt-2">✓ Saved — completely inert until step 2 reuses it.</p>
        )}
      </div>

      <div className="flex md:flex-col items-center justify-center text-ink-500 text-xl px-2">→</div>

      <div className="panel p-4 bg-surface-800 border-surface-600">
        <div className="flex items-center gap-2 mb-3">
          <span className="w-5 h-5 rounded-full bg-signal-amber/20 text-signal-amber text-xs flex items-center justify-center font-bold shrink-0">
            2
          </span>
          <p className="text-sm font-medium text-ink-100">Trigger reuse (vulnerable)</p>
        </div>
        <p className="text-xs text-ink-500 mb-3">Reads the stored value back and reuses it unsafely.</p>
        {step2 && (
          <button
            onClick={() => run(step2.key)}
            disabled={loading}
            className="btn-primary text-xs w-full disabled:opacity-50"
          >
            {loading && lastAction === step2.key ? "Running…" : step2.label.replace(/^\d+\.\s*/, "")}
          </button>
        )}
        {lastAction === step2?.key && interaction && (
          <pre className={`code-panel mt-3 text-xs max-h-40 overflow-y-auto ${interaction.error ? "text-signal-red" : "text-ink-100"}`}>
            {interaction.error ?? JSON.stringify(interaction.result, null, 2)}
          </pre>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Shared: filter-blocked banner (auto-detected from error text)      */
/* ------------------------------------------------------------------ */
function FilterBanner({ error }: { error?: string }) {
  if (!error || !error.toLowerCase().includes("block")) return null;
  return (
    <div className="mb-3 px-3 py-2 rounded-md bg-signal-red/10 border border-signal-red/40 flex items-center gap-2">
      <span className="text-signal-red text-sm">🛑</span>
      <div>
        <p className="text-signal-red text-xs font-medium">Security filter: BLOCKED</p>
        <p className="text-ink-500 text-xs">{error}</p>
      </div>
    </div>
  );
}

function isProductArray(result: any): result is Record<string, any>[] {
  return Array.isArray(result) && result.length > 0 && typeof result[0] === "object" && result[0] !== null;
}

/* ------------------------------------------------------------------ */
/* Product/store-front labs — search bar + product grid               */
/* ------------------------------------------------------------------ */
export function StorefrontShell({ fields, values, onChange, onSubmit, loading, interaction }: CommonProps) {
  const [showRaw, setShowRaw] = useState(false);
  const rows = isProductArray(interaction?.result) ? interaction.result : null;
  const columns = rows && rows.length > 0 ? Object.keys(rows[0]) : [];
  const titleKey = columns.find((c) => /name|title|browser_name|welcome_text|display/i.test(c)) ?? columns[0];

  return (
    <div>
      <div className="rounded-lg border border-surface-600 bg-surface-950 p-4 mb-4">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-signal-teal">🛍️</span>
          <p className="text-sm font-semibold text-ink-100">SQLi Lab Storefront</p>
        </div>
        <p className="text-xs text-ink-500 mb-3">Browse products, search, and filter — like any normal store.</p>

        <div className="flex flex-wrap gap-2">
          {fields.map((f) => (
            <input
              key={f.key}
              value={values[f.key] ?? ""}
              onChange={(e) => onChange(f.key, e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && onSubmit()}
              placeholder={f.placeholder ?? f.label}
              className="flex-1 min-w-[140px] bg-surface-900 border border-surface-600 rounded-md px-3 py-2 text-sm font-mono focus:outline-none focus:border-signal-teal"
            />
          ))}
          <button onClick={onSubmit} disabled={loading} className="btn-primary text-sm disabled:opacity-50">
            {loading ? "Searching…" : "Search"}
          </button>
        </div>
      </div>

      {interaction && <FilterBanner error={interaction.error} />}

      {interaction && rows && rows.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-3">
          {rows.map((row: any, i: number) => (
            <div key={i} className="panel p-3 bg-surface-800 border-surface-600">
              <p className="text-xs text-ink-500 mb-1">{titleKey}</p>
              <p className="text-sm font-mono text-ink-100 break-all">{String(row[titleKey] ?? "—")}</p>
              {columns
                .filter((c) => c !== titleKey)
                .map((c) => (
                  <p key={c} className="text-signal-teal text-xs font-mono mt-1 break-all">
                    {c}: {String(row[c])}
                  </p>
                ))}
            </div>
          ))}
        </div>
      ) : (
        interaction &&
        !interaction.error && <p className="text-ink-500 text-sm mb-3">No results.</p>
      )}

      {interaction && (
        <button onClick={() => setShowRaw((s) => !s)} className="text-xs text-ink-500 hover:text-ink-300">
          {showRaw ? "Hide" : "Show"} raw request/response (developer view)
        </button>
      )}
      {showRaw && interaction && <RawDump interaction={interaction} />}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Internal data/reporting console — table output, admin-tool feel    */
/* ------------------------------------------------------------------ */
export function DataConsoleShell({ fields, values, onChange, onSubmit, loading, interaction }: CommonProps) {
  const rows = isProductArray(interaction?.result) ? interaction.result : null;
  const columns = rows && rows.length > 0 ? Object.keys(rows[0]) : [];

  return (
    <div>
      <div className="rounded-lg border border-surface-600 bg-surface-950 p-4 mb-4">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-signal-blue font-mono">▸_</span>
          <p className="text-sm font-semibold text-ink-100">Internal Query Console</p>
        </div>
        <p className="text-xs text-ink-500 mb-3">Staff tooling — not a customer-facing surface.</p>

        <div className="flex flex-wrap gap-2">
          {fields.map((f) => (
            <div key={f.key} className="flex-1 min-w-[140px]">
              <label className="text-xs text-ink-500 block mb-1">{f.label}</label>
              <input
                value={values[f.key] ?? ""}
                onChange={(e) => onChange(f.key, e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && onSubmit()}
                placeholder={f.placeholder}
                className="w-full bg-surface-900 border border-surface-600 rounded-md px-3 py-2 text-sm font-mono focus:outline-none focus:border-signal-blue"
              />
            </div>
          ))}
        </div>
        <button onClick={onSubmit} disabled={loading} className="btn-primary text-sm mt-2 disabled:opacity-50">
          {loading ? "Running…" : "Run Query"}
        </button>
      </div>

      {interaction && <FilterBanner error={interaction.error} />}

      {interaction && rows && rows.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full text-sm font-mono border-collapse mb-3">
            <thead>
              <tr className="border-b border-surface-600">
                {columns.map((c) => (
                  <th key={c} className="text-left text-ink-500 font-normal px-2 py-1.5 text-xs uppercase tracking-wide">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row: any, i: number) => (
                <tr key={i} className="border-b border-surface-800">
                  {columns.map((c) => (
                    <td key={c} className="px-2 py-1.5 text-ink-100 break-all">
                      {String(row[c])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        interaction &&
        !interaction.error &&
        (interaction.result && typeof interaction.result === "object" && !Array.isArray(interaction.result) ? (
          <div className="panel p-4 bg-surface-950 border-surface-700 mb-3">
            <p className="text-xs text-ink-500 uppercase tracking-wide mb-2">Query result</p>
            <div className="space-y-1">
              {Object.entries(interaction.result).map(([k, v]) => (
                <p key={k} className="text-sm font-mono">
                  <span className="text-ink-500">{k}:</span>{" "}
                  <span className={typeof v === "boolean" ? (v ? "text-signal-green" : "text-signal-red") : "text-ink-100"}>
                    {String(v)}
                  </span>
                </p>
              ))}
            </div>
          </div>
        ) : (
          <pre className="code-panel text-ink-100 mb-3">{JSON.stringify(interaction.result, null, 2)}</pre>
        ))
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Cookie-driven pickers — realistic "site preferences" panel         */
/* ------------------------------------------------------------------ */
export function PreferencesShell({ fields, values, onChange, onSubmit, loading, interaction }: CommonProps) {
  const [showRaw, setShowRaw] = useState(false);
  return (
    <div>
      <div className="max-w-sm mx-auto panel p-5 bg-surface-800 border-surface-600">
        <div className="flex items-center gap-2 mb-4">
          <span className="text-signal-teal">⚙️</span>
          <p className="text-sm font-semibold text-ink-100">Site preferences</p>
        </div>
        {fields.map((f) => (
          <div key={f.key} className="mb-3">
            <label className="text-xs text-ink-500 block mb-1">
              {f.label} <span className="text-ink-500/70">(stored as a cookie)</span>
            </label>
            <input
              value={values[f.key] ?? ""}
              onChange={(e) => onChange(f.key, e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && onSubmit()}
              placeholder={f.placeholder}
              className="w-full bg-surface-950 border border-surface-600 rounded-md px-3 py-2 text-sm font-mono focus:outline-none focus:border-signal-teal"
            />
          </div>
        ))}
        <button onClick={onSubmit} disabled={loading} className="btn-primary text-sm w-full disabled:opacity-50">
          {loading ? "Applying…" : "Apply preference"}
        </button>

        {interaction && (
          <div className="mt-4 pt-4 border-t border-surface-700">
            {interaction.error ? (
              <p className="text-signal-red text-xs">{interaction.error}</p>
            ) : Array.isArray(interaction.result) && interaction.result.length > 0 ? (
              <div className="space-y-1">
                {interaction.result.map((row: any, i: number) => (
                  <p key={i} className="text-xs font-mono text-ink-100">
                    {Object.values(row).join(" · ")}
                  </p>
                ))}
              </div>
            ) : (
              <p className="text-ink-500 text-xs">No matching preference found.</p>
            )}
          </div>
        )}
      </div>
      {interaction && (
        <button onClick={() => setShowRaw((s) => !s)} className="text-xs text-ink-500 hover:text-ink-300 mt-3 block mx-auto">
          {showRaw ? "Hide" : "Show"} raw request/response (developer view)
        </button>
      )}
      {showRaw && interaction && <RawDump interaction={interaction} />}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Header-driven features — dev-tools-style header inspector          */
/* ------------------------------------------------------------------ */
export function HeaderInspectorShell({ fields, values, onChange, onSubmit, loading, interaction }: CommonProps) {
  return (
    <div>
      <div className="panel p-4 bg-surface-950 border-surface-700 mb-4">
        <p className="text-xs text-ink-500 uppercase tracking-wide mb-3">Outgoing request headers</p>
        {fields.map((f) => (
          <div key={f.key} className="flex items-center gap-2 mb-2 font-mono text-sm">
            <span className="text-signal-blue shrink-0">{f.key}:</span>
            <input
              value={values[f.key] ?? ""}
              onChange={(e) => onChange(f.key, e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && onSubmit()}
              placeholder={f.placeholder}
              className="flex-1 bg-transparent text-ink-100 focus:outline-none border-b border-surface-600 focus:border-signal-teal"
            />
          </div>
        ))}
        <p className="text-xs text-ink-500 mt-2">Normally set automatically by your browser/client — overridden here for testing.</p>
      </div>

      <button onClick={onSubmit} disabled={loading} className="btn-primary text-sm mb-4 disabled:opacity-50">
        {loading ? "Sending…" : "Send request"}
      </button>

      {interaction && (
        <div>
          <p className="text-xs text-ink-500 uppercase tracking-wide mb-1">Response</p>
          <pre className={`code-panel max-h-64 overflow-y-auto ${interaction.error ? "text-signal-red" : "text-ink-100"}`}>
            {interaction.error ?? JSON.stringify(interaction.result, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Multi-field POST forms — a real-looking form with submit feedback  */
/* ------------------------------------------------------------------ */
export function ContactFormShell({ fields, values, onChange, onSubmit, loading, interaction }: CommonProps) {
  const [showRaw, setShowRaw] = useState(false);
  return (
    <div>
      <div className="max-w-md mx-auto panel p-5 bg-surface-800 border-surface-600">
        {fields.map((f) => (
          <div key={f.key} className="mb-3">
            <label className="text-xs text-ink-500 block mb-1">{f.label}</label>
            <input
              value={values[f.key] ?? ""}
              onChange={(e) => onChange(f.key, e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && onSubmit()}
              placeholder={f.placeholder}
              className="w-full bg-surface-950 border border-surface-600 rounded-md px-3 py-2 text-sm font-mono focus:outline-none focus:border-signal-teal"
            />
          </div>
        ))}
        <button onClick={onSubmit} disabled={loading} className="btn-primary text-sm w-full disabled:opacity-50">
          {loading ? "Submitting…" : "Submit"}
        </button>
      </div>

      {interaction && (
        <pre className={`code-panel mt-4 max-h-64 overflow-y-auto ${interaction.error ? "text-signal-red" : "text-ink-100"}`}>
          {interaction.error ?? JSON.stringify(interaction.result, null, 2)}
        </pre>
      )}
      {interaction && (
        <button onClick={() => setShowRaw((s) => !s)} className="text-xs text-ink-500 hover:text-ink-300 mt-2">
          {showRaw ? "Hide" : "Show"} executed query (developer view)
        </button>
      )}
      {showRaw && interaction && <RawDump interaction={interaction} />}
    </div>
  );
}

function RawDump({ interaction }: { interaction: any }) {
  return (
    <pre className="code-panel mt-2 text-ink-300 max-h-48 overflow-y-auto">
      {JSON.stringify({ executedQuery: interaction.executedQuery, result: interaction.result }, null, 2)}
    </pre>
  );
}
