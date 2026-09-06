import { getLab } from "../labs/registry";
import { resetProgress } from "./progressService";
import { clearDebugSnapshot } from "../target-app/debugStore";

export function resetLab(labId: string): { ok: true } | { error: string } {
  const lab = getLab(labId);
  if (!lab) return { error: "Lab not found or not yet available." };

  lab.reset();
  resetProgress(labId);
  clearDebugSnapshot(labId);
  return { ok: true };
}
