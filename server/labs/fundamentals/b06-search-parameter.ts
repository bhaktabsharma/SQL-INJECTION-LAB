import type { Request } from "express";
import { rawDb } from "../../db/client";
import { totalVisibleProducts } from "../helpers";
import type { LabDefinition } from "../types";

/**
 * B06 — Search Parameter SQL Injection
 * A more advanced search box matches against two columns (name and
 * description) instead of one. The learner needs to break out of the
 * first LIKE clause AND account for the second one — usually by
 * commenting it out — rather than just adding an OR.
 */
export const b06SearchParameter: LabDefinition = {
  id: "b06-search-parameter",
  title: "Search Parameter SQL Injection",
  category: "Fundamentals",
  difficulty: "beginner",
  inputContext: "GET parameter (?q=)",
  interactionSpec: {
    method: "GET",
    uiPersona: "storefront",
    fields: [{ key: "q", label: "Search term", location: "query", placeholder: "e.g. book" }],
  },
  objective:
    "This search matches both product names and descriptions in a single query. Make it return every visible product.",
  description: "An 'advanced search' box that checks both the name and description fields for a match.",
  xp: 100,
  status: "available",
  hints: [
    "This query has two LIKE conditions joined by OR — the same search term is inserted into both.",
    "Because your input lands in two places, a payload ending in a comment can break the parentheses. You don't need a comment here at all.",
    "The classic payload still works cleanly in both slots: ' OR '1'='1",
  ],
  solution: {
    vulnerableQuery:
      "SELECT id, name, description, price FROM lab_products WHERE (name LIKE '%${input}%' OR description LIKE '%${input}%') AND is_hidden = 0",
    safeQuery:
      "SELECT id, name, description, price FROM lab_products WHERE (name LIKE '%' || ? || '%' OR description LIKE '%' || ? || '%') AND is_hidden = 0",
    rootCause:
      "The same unsanitized input is concatenated into two separate LIKE clauses, so whatever you inject is duplicated into both places in the final query.",
    explanation:
      "Submitting `' OR '1'='1` turns each `LIKE '%<input>%'` into `LIKE '%' OR '1'='1%'`. The `LIKE '%'` fragment alone is already true for any non-null value, so both the name and description clauses become unconditionally true — no comment or parenthesis-balancing needed, since the payload is syntactically self-contained in each slot.",
    remediation:
      "Parameterize both LIKE clauses independently with bound values — string concatenation is unsafe here regardless of how many times the input is reused in the query.",
  },

  handle(req: Request) {
    const q = typeof req.query.q === "string" ? req.query.q : "";
    const query = `SELECT id, name, description, price FROM lab_products WHERE (name LIKE '%${q}%' OR description LIKE '%${q}%') AND is_hidden = 0`;

    try {
      const rows = rawDb.prepare(query).all() as unknown[];
      const exploited = q.trim().length > 0 && rows.length >= totalVisibleProducts() && totalVisibleProducts() > 1;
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
