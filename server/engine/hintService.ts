import { getLab } from "../labs/registry";
import { recordHintUsed, getProgress } from "./progressService";

export function revealNextHint(labId: string): { hint: string; hintNumber: number; totalHints: number } | { error: string } {
  const lab = getLab(labId);
  if (!lab) return { error: "Lab not found or not yet available." };

  const progress = getProgress(labId);
  const nextIndex = progress.hintsUsed;

  if (nextIndex >= lab.hints.length) {
    return { error: "No more hints available for this lab." };
  }

  recordHintUsed(labId);
  return {
    hint: lab.hints[nextIndex],
    hintNumber: nextIndex + 1,
    totalHints: lab.hints.length,
  };
}
