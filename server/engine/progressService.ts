import { db } from "../db/client";
import { labProgress } from "../db/schema";
import { eq } from "drizzle-orm";

export interface ProgressRow {
  labId: string;
  completed: boolean;
  attempts: number;
  hintsUsed: number;
  xpEarned: number;
  completedAt: string | null;
  exploitConfirmed: boolean;
}

function ensureRow(labId: string): ProgressRow {
  const existing = db.select().from(labProgress).where(eq(labProgress.labId, labId)).get();
  if (existing) return existing as ProgressRow;

  db.insert(labProgress)
    .values({ labId, completed: false, attempts: 0, hintsUsed: 0, xpEarned: 0, exploitConfirmed: false })
    .run();
  return {
    labId,
    completed: false,
    attempts: 0,
    hintsUsed: 0,
    xpEarned: 0,
    completedAt: null,
    exploitConfirmed: false,
  };
}

export function getProgress(labId: string): ProgressRow {
  return ensureRow(labId);
}

export function getAllProgress(): ProgressRow[] {
  return db.select().from(labProgress).all() as ProgressRow[];
}

export function recordAttempt(labId: string) {
  ensureRow(labId);
  db.update(labProgress)
    .set({ attempts: getProgress(labId).attempts + 1 })
    .where(eq(labProgress.labId, labId))
    .run();
}

export function recordCompletion(labId: string, baseXp: number) {
  const current = ensureRow(labId);
  if (current.completed) return current;

  const hintPenalty = current.hintsUsed * Math.round(baseXp * 0.1);
  const xpEarned = Math.max(baseXp - hintPenalty, Math.round(baseXp * 0.4));

  db.update(labProgress)
    .set({ completed: true, xpEarned, completedAt: new Date().toISOString() })
    .where(eq(labProgress.labId, labId))
    .run();

  return getProgress(labId);
}

export function recordHintUsed(labId: string) {
  const current = ensureRow(labId);
  db.update(labProgress)
    .set({ hintsUsed: current.hintsUsed + 1 })
    .where(eq(labProgress.labId, labId))
    .run();
  return getProgress(labId);
}

/**
 * Records that the exploit itself was genuinely verified server-side.
 * This is what gates the flag-reveal endpoint — NOT the flag submission.
 * One-way: never un-confirms except via an explicit lab reset.
 */
export function recordExploitConfirmed(labId: string) {
  ensureRow(labId);
  db.update(labProgress).set({ exploitConfirmed: true }).where(eq(labProgress.labId, labId)).run();
}

export function resetProgress(labId: string) {
  db.update(labProgress)
    .set({ completed: false, attempts: 0, hintsUsed: 0, xpEarned: 0, completedAt: null, exploitConfirmed: false })
    .where(eq(labProgress.labId, labId))
    .run();
}
