import type { Request } from "express";
import { rawDb } from "../../db/client";
import type { LabDefinition } from "../types";

/**
 * I01 — URL Parameter SQL Injection
 * A referral-code lookup, string context like B01/B04, but with a trailing
 * `AND active = 1` filter (like B10) — the learner has to combine both
 * ideas: string breakout AND a comment to defeat the trailing filter.
 */
export const i01UrlParameter: LabDefinition = {
  id: "i01-url-parameter",
  title: "URL Parameter SQL Injection",
  category: "Fundamentals",
  difficulty: "intermediate",
  inputContext: "GET parameter (?ref=)",
  interactionSpec: {
    method: "GET",
    uiPersona: "storefront",
    fields: [{ key: "ref", label: "Referral code", location: "query", placeholder: "e.g. SAVE10" }],
  },
  objective:
    "Referral codes are looked up by code. There's a deactivated internal staff code in the same table with unlimited uses — reveal it.",
  description: "Only active referral codes are ever meant to be returned by this lookup.",
  xp: 150,
  status: "available",
  hints: [
    "This is a string context, like the search box, but with an extra filter condition after your input.",
    "A plain OR trick alone won't reveal inactive codes — the trailing filter still applies to it due to operator precedence.",
    "Comment out the trailing filter: SAVE10' OR '1'='1' -- ",
  ],
  solution: {
    vulnerableQuery:
      "SELECT code, owner_username, uses_remaining FROM lab_referrals WHERE code = '${input}' AND active = 1",
    safeQuery: "SELECT code, owner_username, uses_remaining FROM lab_referrals WHERE code = ? AND active = 1",
    rootCause: "The referral code is concatenated directly into a string equality check with no parameterization.",
    explanation:
      "`SAVE10' OR '1'='1' -- ` closes the string, adds an always-true condition, and comments out the trailing `AND active = 1`, revealing the deactivated internal staff code alongside every other row.",
    remediation: "Bind the code as a parameter; never rely on a trailing filter clause for security.",
  },

  handle(req: Request) {
    const ref = typeof req.query.ref === "string" ? req.query.ref : "";
    const query = `SELECT code, owner_username, uses_remaining, active FROM lab_referrals WHERE code = '${ref}' AND active = 1`;

    try {
      const rows = rawDb.prepare(query).all() as { active: number }[];
      const exploited = rows.some((r) => r.active === 0);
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
