import { useState } from "react";
import { api } from "../lib/api";

export function SolutionPanel({ labId, unlocked }: { labId: string; unlocked: boolean }) {
  const [solution, setSolution] = useState<any>(null);
  const [revealed, setRevealed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function reveal() {
    try {
      const res = await api.getSolution(labId);
      setSolution(res);
      setRevealed(true);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Solution not available yet.");
    }
  }

  if (!unlocked) {
    return (
      <div className="panel p-4 text-sm text-ink-500">
        Complete the lab to unlock the full solution and remediation notes.
      </div>
    );
  }

  if (!revealed) {
    return (
      <div className="panel p-4">
        <button onClick={reveal} className="btn-secondary text-sm">
          Reveal solution
        </button>
        {error && <p className="text-signal-red text-xs mt-2">{error}</p>}
      </div>
    );
  }

  return (
    <div className="panel p-4 space-y-4">
      <div>
        <p className="text-xs text-ink-500 uppercase tracking-wide mb-1">Vulnerable query</p>
        <pre className="code-panel text-signal-red">{solution.vulnerableQuery}</pre>
      </div>
      <div>
        <p className="text-xs text-ink-500 uppercase tracking-wide mb-1">Safe equivalent</p>
        <pre className="code-panel text-signal-green">{solution.safeQuery}</pre>
      </div>
      <div>
        <p className="text-xs text-ink-500 uppercase tracking-wide mb-1">Root cause</p>
        <p className="text-sm text-ink-300">{solution.rootCause}</p>
      </div>
      <div>
        <p className="text-xs text-ink-500 uppercase tracking-wide mb-1">Why it worked</p>
        <p className="text-sm text-ink-300">{solution.explanation}</p>
      </div>
      <div>
        <p className="text-xs text-ink-500 uppercase tracking-wide mb-1">Remediation</p>
        <p className="text-sm text-ink-300">{solution.remediation}</p>
      </div>
    </div>
  );
}
