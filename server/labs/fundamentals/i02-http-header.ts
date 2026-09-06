import type { Request } from "express";
import { rawDb } from "../../db/client";
import type { LabDefinition } from "../types";

/**
 * I02 — HTTP Header SQL Injection
 * The server reads a custom header to apply regional pricing. Demonstrates
 * that headers are just as attacker-controlled as form fields or cookies.
 */
export const i02HttpHeader: LabDefinition = {
  id: "i02-http-header",
  title: "HTTP Header SQL Injection",
  category: "Fundamentals",
  difficulty: "intermediate",
  inputContext: "HTTP header (X-Client-Region)",
  interactionSpec: {
    method: "GET",
    uiPersona: "headerInspector",
    fields: [
      { key: "X-Client-Region", label: "X-Client-Region header", location: "header", placeholder: "US / EU / APAC" },
    ],
  },
  objective:
    "Pricing is adjusted based on a region header your client sends. There's a hidden internal QA region with a free (0x) multiplier — reveal it.",
  description: "Normally set automatically by a region-detection script, but it's an ordinary request header you fully control.",
  xp: 150,
  status: "available",
  hints: [
    "This value is inserted into a query exactly like a form field would be — it's just delivered as a header instead.",
    "The query filters out inactive regions afterward — you'll need to defeat that filter, not just add an OR.",
    "Try: US' OR '1'='1' -- ",
  ],
  solution: {
    vulnerableQuery:
      "SELECT region_code, region_name, multiplier FROM lab_region_pricing WHERE region_code = '${header}' AND active = 1",
    safeQuery: "SELECT region_code, region_name, multiplier FROM lab_region_pricing WHERE region_code = ? AND active = 1",
    rootCause:
      "The server trusts a client-supplied HTTP header and concatenates it directly into a query, even though headers are fully attacker-controlled.",
    explanation:
      "`US' OR '1'='1' -- ` closes the string, adds an always-true condition, and comments out `AND active = 1`, revealing the hidden internal region that should never be selectable.",
    remediation: "Validate headers against an allowlist and parameterize the query regardless of the input's source.",
  },

  handle(req: Request) {
    const region = typeof req.headers["x-client-region"] === "string" ? req.headers["x-client-region"] : "US";
    const query = `SELECT region_code, region_name, multiplier, active FROM lab_region_pricing WHERE region_code = '${region}' AND active = 1`;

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
