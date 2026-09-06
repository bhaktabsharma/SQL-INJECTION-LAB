import type { Request } from "express";
import { rawDb } from "../../db/client";
import { realUserPasswords } from "../helpers";
import type { LabDefinition } from "../types";

function isBlocked(raw: string): boolean {
  return raw.includes("'") || raw.includes("--");
}

/**
 * P05 — Input Normalization Bypass
 * The filter checks the RAW input for dangerous characters, but the app
 * then decodes percent-encoding as a "feature" (supporting encoded
 * search terms) AFTER that check has already passed — so a payload
 * written using %27 / %2D%2D sails through the filter untouched, then
 * gets turned into real SQL syntax by the app's own decoding step.
 */
export const p05NormalizationBypass: LabDefinition = {
  id: "p05-normalization-bypass",
  title: "Filtered Product Search",
  category: "Filter Bypass",
  difficulty: "pro",
  inputContext: "POST body (searchTerm)",
  interactionSpec: {
    method: "POST",
    uiPersona: "storefront",
    fields: [{ key: "searchTerm", label: "Search term", location: "body", placeholder: "e.g. keyboard" }],
  },
  objective:
    "This search filter blocks quotes and double-dashes outright. The app also decodes percent-encoded text as a feature — figure out what that means for the filter's timing.",
  description: "Supports encoded search terms like 'caf%C3%A9' for accented characters — a real, reasonable-sounding feature.",
  xp: 480,
  status: "available",
  hints: [
    "Confirm the filter is real: a literal quote or -- in your input gets rejected immediately.",
    "The filter runs BEFORE the app decodes percent-encoded text — what does that mean for something that's encoded when it arrives?",
    "Try %27 in place of a quote, and %2D%2D in place of --.",
  ],
  solution: {
    vulnerableQuery: "SELECT id, name, description, price FROM lab_products WHERE name LIKE '%${decoded}%'",
    safeQuery: "SELECT id, name, description, price FROM lab_products WHERE name LIKE '%' || ? || '%'",
    rootCause:
      "The filter inspects the input before decoding happens, but the query uses the input AFTER decoding — an ordering mismatch between the security check and the actual value used.",
    explanation:
      "`%27 UNION SELECT id, username, password, 1 FROM lab_users%2D%2D` contains no literal quote or `--`, so it passes the filter untouched. The app's own `decodeURIComponent()` step then turns `%27` into `'` and `%2D%2D` into `--` right before the query runs, completing the injection the filter thought it had blocked.",
    remediation:
      "Always validate input AFTER all decoding/normalization steps are complete — checking data before it reaches its final form is a common and dangerous ordering bug.",
  },

  handle(req: Request) {
    const raw = typeof req.body?.searchTerm === "string" ? req.body.searchTerm : "";

    if (isBlocked(raw)) {
      return { result: [], executedQuery: undefined, error: "Request blocked: forbidden character detected." };
    }

    let decoded: string;
    try {
      decoded = decodeURIComponent(raw);
    } catch {
      decoded = raw;
    }

    const query = `SELECT id, name, description, price FROM lab_products WHERE name LIKE '%${decoded}%'`;

    try {
      const rows = rawDb.prepare(query).all() as { description: string }[];
      const realPasswords = new Set(realUserPasswords());
      const exploited = rows.some((r) => realPasswords.has(r.description));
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
