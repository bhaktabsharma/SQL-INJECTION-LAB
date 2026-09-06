import type { Request } from "express";
import { rawDb } from "../../db/client";
import { realUserPasswords } from "../helpers";
import type { LabDefinition } from "../types";

/**
 * Dynamic Column SQL Injection
 * A "customize your view" feature lets the user pick which field appears
 * as the highlighted column — inserted directly into the SELECT list
 * itself, not a WHERE clause. Column names can never be bound parameters,
 * so a naive implementation takes the raw value straight into the query —
 * and since it's already inside the SELECT list, a parenthesized scalar
 * subquery slots in perfectly as a replacement "column".
 */
export const dc01DynamicColumn: LabDefinition = {
  id: "dc01-dynamic-column",
  title: "Configurable Product Listing",
  category: "Advanced SQL Injection",
  difficulty: "advanced",
  inputContext: "GET parameter (?highlight=)",
  interactionSpec: {
    method: "GET",
    uiPersona: "storefront",
    fields: [{ key: "highlight", label: "Highlight field", location: "query", placeholder: "name or price" }],
  },
  objective: "This listing lets you pick which field to highlight. It should only ever show product data — make it show something else entirely.",
  description: "Normally set to 'name' or 'price' by a dropdown, but nothing validates it server-side.",
  xp: 220,
  status: "available",
  hints: [
    "This value goes directly into the list of columns being selected, not a filter condition.",
    "A parenthesized subquery can stand in for a column name almost anywhere a column name is expected.",
    "Try: (SELECT password FROM lab_users WHERE username='admin')",
  ],
  solution: {
    vulnerableQuery: "SELECT id, ${input} as highlight FROM lab_products WHERE is_hidden = 0",
    safeQuery: "-- Column selection can't be a bound parameter — validate against an allowlist ('name', 'price') instead.",
    rootCause: "The chosen field name is inserted directly into the SELECT list, with no validation against the two legitimate options at all.",
    explanation:
      "A scalar subquery in parentheses is syntactically valid wherever a column expression is expected. `(SELECT password FROM lab_users WHERE username='admin')` evaluates once and appears as the 'highlight' value for every row, extracting the real password with no WHERE-clause injection needed at all.",
    remediation: "Column selections must be validated against a strict allowlist before use — they can never be safely parameterized as bound values.",
  },

  handle(req: Request) {
    const highlight = typeof req.query.highlight === "string" ? req.query.highlight : "name";
    const query = `SELECT id, ${highlight} as highlight FROM lab_products WHERE is_hidden = 0`;

    try {
      const rows = rawDb.prepare(query).all() as { highlight: unknown }[];
      const realPasswords = new Set(realUserPasswords());
      const exploited = rows.some((r) => typeof r.highlight === "string" && realPasswords.has(r.highlight));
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
