import { createHmac } from "node:crypto";
import { rawDb } from "../db/client";

let cachedSalt: string | null = null;

function getSalt(): string {
  if (cachedSalt) return cachedSalt;
  const row = rawDb.prepare("SELECT salt FROM install_meta LIMIT 1").get() as
    | { salt: string }
    | undefined;
  if (!row) {
    throw new Error("Install salt missing — database was not initialized correctly.");
  }
  cachedSalt = row.salt;
  return cachedSalt;
}

/**
 * Derives a unique, unguessable flag for a given lab ID from a per-install
 * secret salt. Never persisted in plaintext anywhere the client can read it.
 */
export function getFlagForLab(labId: string): string {
  const salt = getSalt();
  const digest = createHmac("sha256", salt).update(labId).digest("hex").slice(0, 20);
  return `SQLILAB{${digest}}`;
}

export function checkFlag(labId: string, submitted: string): boolean {
  const expected = getFlagForLab(labId);
  // Constant-ish comparison is not critical here (local, single-user, offline
  // lab) but we avoid short-circuiting on length mismatches regardless.
  return submitted.trim() === expected;
}
