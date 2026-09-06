import type { Request } from "express";
import { rawDb } from "../../db/client";
import type { LabDefinition } from "../types";

/** A simple (and incomplete) keyword blacklist — realistic in that it
 * blocks the most common naive payloads without blocking SQL entirely. */
function isBlocked(input: string): boolean {
  const lowered = input.toLowerCase();
  return lowered.includes("--") || lowered.includes("union");
}

/**
 * E02 — Filtered Blind SQL Injection
 * Same unsatisfiable-condition blind pattern as I10/A08, but this time a
 * keyword filter blocks the usual `--` line-comment and `union`. The
 * classic bypass still works once you realize SQLite also supports
 * `/* ... *\/`-style block comments, which aren't on the blacklist.
 */
export const e02FilteredBlind: LabDefinition = {
  id: "e02-filtered-blind",
  title: "Premium Status Check",
  category: "Filter Bypass",
  difficulty: "expert",
  inputContext: "GET parameter (?id=)",
  interactionSpec: {
    method: "GET",
    uiPersona: "dataConsole",
    fields: [{ key: "id", label: "Account ID", location: "query", placeholder: "e.g. 999" }],
  },
  objective:
    "Same true/false signal as before, but a filter now blocks the usual '--' comment technique and the word 'union'. Find another way to comment out the trailing condition.",
  description: "A basic keyword filter has been added. It isn't as thorough as it looks.",
  xp: 340,
  status: "available",
  hints: [
    "Confirm the filter is real — try your usual '--' payload and see it get blocked.",
    "SQL comments aren't limited to one style. SQLite also supports a different comment syntax entirely.",
    "Try replacing -- with: /*",
  ],
  solution: {
    vulnerableQuery: "SELECT COUNT(*) as c FROM lab_users WHERE id = ${input} AND role = 'legendary-tier-unicorn'",
    safeQuery: "SELECT COUNT(*) as c FROM lab_users WHERE id = ? AND role = 'legendary-tier-unicorn'",
    rootCause:
      "The keyword filter only blocks '--' and 'union' — a narrow blacklist that misses SQLite's C-style block comments entirely.",
    explanation:
      "`999 OR 1=1 /*` opens a block comment that's never explicitly closed, so it silently consumes everything appended after it — including the trailing role check — exactly like `--` would, just with different syntax the filter never accounted for.",
    remediation:
      "Blacklists are inherently incomplete — use parameterized queries instead of trying to enumerate every dangerous pattern.",
  },

  handle(req: Request) {
    const idRaw = typeof req.query.id === "string" ? req.query.id : "1";

    if (isBlocked(idRaw)) {
      return { result: { found: false }, executedQuery: undefined, error: "Request blocked: forbidden keyword detected." };
    }

    const query = `SELECT COUNT(*) as c FROM lab_users WHERE id = ${idRaw} AND role = 'legendary-tier-unicorn'`;

    try {
      const row = rawDb.prepare(query).get() as { c: number };
      const found = row.c > 0;
      return {
        result: { found },
        executedQuery: query,
        ...(found ? { exploited: true } : {}),
      };
    } catch (err) {
      return { result: { found: false }, executedQuery: query, error: err instanceof Error ? err.message : "Query error" };
    }
  },

  reset() {},
};
