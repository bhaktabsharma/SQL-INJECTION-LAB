import type { Request } from "express";
import { rawDb } from "../../db/client";
import { realUserPasswords } from "../helpers";
import type { LabDefinition } from "../types";

/** Case-SENSITIVE check — a very real, very common mistake. SQL keywords
 * are never case-sensitive to the database itself, only to a naive filter
 * that forgot to normalize case before comparing. Only "UNION" is
 * blocked here — the query has no trailing clause to neutralize, so this
 * cleanly isolates the case-bypass technique on its own. */
function isBlocked(input: string): boolean {
  return input.includes("UNION");
}

/**
 * Case-Sensitivity Filter Bypass
 * The filter blocks the exact uppercase spelling "UNION" — but SQLite
 * (like every SQL engine) treats keywords as fully case-insensitive, so
 * simply lowercasing the payload sails through a check that was never
 * actually comparing meaning, only exact text.
 */
export const cs01CaseSensitivityBypass: LabDefinition = {
  id: "cs01-case-sensitivity-bypass",
  title: "SKU Availability Check",
  category: "Filter Bypass",
  difficulty: "intermediate",
  inputContext: "GET parameter (?id=)",
  interactionSpec: {
    method: "GET",
    uiPersona: "storefront",
    fields: [{ key: "id", label: "Product ID", location: "query", placeholder: "e.g. 0" }],
  },
  objective: "A filter blocks the word 'UNION' — but only in exactly that case. Extract real credentials anyway.",
  description: "The filter is doing an exact substring check, not checking what the text actually means to the database.",
  xp: 150,
  status: "available",
  hints: [
    "Try a payload with uppercase UNION first — confirm it really is blocked.",
    "SQL keywords don't care about case at all to the database itself — only to whatever's checking them beforehand.",
    "Try lowercase: 0 union select id,username,password from lab_users",
  ],
  solution: {
    vulnerableQuery: "SELECT id, name, price FROM lab_products WHERE id = ${input}",
    safeQuery: "SELECT id, name, price FROM lab_products WHERE id = ?",
    rootCause: "The filter does an exact-case substring check for 'UNION', never normalizing case before comparing.",
    explanation:
      "SQLite parses `union`, `Union`, and `UNION` identically — keywords are always case-insensitive to the database. The filter's exact-case check simply never matches lowercase input, letting the identical technique through untouched.",
    remediation: "Normalize case (or better, abandon keyword blacklisting entirely) before comparing — and remember the database never cared about case to begin with.",
  },

  handle(req: Request) {
    const idRaw = typeof req.query.id === "string" ? req.query.id : "1";

    if (isBlocked(idRaw)) {
      return { result: [], executedQuery: undefined, error: "Request blocked: forbidden keyword detected." };
    }

    const query = `SELECT id, name, price FROM lab_products WHERE id = ${idRaw}`;

    try {
      const rows = rawDb.prepare(query).all() as { price: unknown }[];
      const realPasswords = new Set(realUserPasswords());
      const exploited = rows.some((r) => typeof r.price === "string" && realPasswords.has(r.price));
      return {
        result: rows,
        executedQuery: query,
        ...(exploited ? { exploited: true } : {}),
      };
    } catch (err) {
      return { result: [], executedQuery: query, error: err instanceof Error ? err.message : "Query error" };
    }
  },

  reset() {},
};
