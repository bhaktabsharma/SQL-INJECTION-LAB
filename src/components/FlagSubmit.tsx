import { useState } from "react";
import { api } from "../lib/api";

export function FlagSubmit({ labId, onSolved }: { labId: string; onSolved: () => void }) {
  const [value, setValue] = useState("");
  const [status, setStatus] = useState<"idle" | "checking" | "correct" | "incorrect">("idle");

  async function submit() {
    if (!value.trim()) return;
    setStatus("checking");
    const res = await api.submitFlag(labId, value.trim());
    if (res.correct) {
      setStatus("correct");
      onSolved();
    } else {
      setStatus("incorrect");
    }
  }

  return (
    <div className="panel p-4">
      <h3 className="font-semibold text-sm text-ink-100 mb-3">Submit flag</h3>
      <div className="flex gap-2">
        <input
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setStatus("idle");
          }}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          placeholder="SQLILAB{...}"
          className="flex-1 bg-surface-950 border border-surface-600 rounded-md px-3 py-2 text-sm font-mono focus:outline-none focus:border-signal-teal"
        />
        <button onClick={submit} disabled={status === "checking"} className="btn-primary text-sm disabled:opacity-50">
          Submit
        </button>
      </div>

      {status === "correct" && (
        <p className="text-signal-green text-sm mt-2">✓ Correct — lab completed. Solution unlocked below.</p>
      )}
      {status === "incorrect" && <p className="text-signal-red text-sm mt-2">Not quite — keep probing the endpoint.</p>}
    </div>
  );
}
