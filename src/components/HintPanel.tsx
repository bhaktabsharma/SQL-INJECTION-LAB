import { useState } from "react";
import { api } from "../lib/api";

export function HintPanel({ labId, totalHints }: { labId: string; totalHints: number }) {
  const [revealed, setRevealed] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function getHint() {
    setLoading(true);
    setError(null);
    try {
      const res = await api.requestHint(labId);
      setRevealed((prev) => [...prev, res.hint]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load hint.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="panel p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-sm text-ink-100">Hints</h3>
        <span className="text-xs text-ink-500">
          {revealed.length}/{totalHints} used
        </span>
      </div>

      <div className="space-y-2 mb-3">
        {revealed.map((hint, i) => (
          <p key={i} className="text-sm text-signal-amber bg-signal-amber/10 border border-signal-amber/30 rounded-md p-2">
            <span className="font-semibold">Hint {i + 1}:</span> {hint}
          </p>
        ))}
      </div>

      {error && <p className="text-signal-red text-xs mb-2">{error}</p>}

      {revealed.length < totalHints && (
        <button onClick={getHint} disabled={loading} className="btn-secondary text-sm w-full disabled:opacity-50">
          {loading ? "Loading…" : `Reveal hint ${revealed.length + 1}/${totalHints}`}
        </button>
      )}
    </div>
  );
}
