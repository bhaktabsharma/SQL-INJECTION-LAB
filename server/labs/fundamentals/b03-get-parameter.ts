import type { Request } from "express";
import { rawDb } from "../../db/client";
import { totalVisibleProducts } from "../helpers";
import type { LabDefinition } from "../types";

/**
 * B03 — GET Parameter SQL Injection
 * A category filter dropdown passes a numeric category ID. Same numeric
 * context as B02, but a different query shape (filtering a listing rather
 * than fetching a single record) and a different exploitation goal:
 * collapsing the filter to show every category's products at once.
 */
export const b03GetParameter: LabDefinition = {
  id: "b03-get-parameter",
  title: "GET Parameter SQL Injection",
  category: "Fundamentals",
  difficulty: "beginner",
  inputContext: "GET parameter (?catId=)",
  interactionSpec: {
    method: "GET",
    uiPersona: "storefront",
    fields: [{ key: "catId", label: "Category ID", location: "query", placeholder: "e.g. 1" }],
  },
  objective:
    "The category filter should only ever return products from one category. Make it return products from every category in a single request.",
  description: "Browsing by category passes a numeric category ID as a GET parameter.",
  xp: 100,
  status: "available",
  hints: [
    "This field behaves like B02's numeric context — no quotes are needed.",
    "Think about what condition, appended after the category ID, would make every row match regardless of category.",
    "Try: 1 OR 1=1",
  ],
  solution: {
    vulnerableQuery: "SELECT id, name, description, price FROM lab_products WHERE category_id = ${input} AND is_hidden = 0",
    safeQuery: "SELECT id, name, description, price FROM lab_products WHERE category_id = ? AND is_hidden = 0",
    rootCause:
      "The category ID is concatenated directly into a numeric WHERE clause with no bound parameter or type validation.",
    explanation:
      "`1 OR 1=1` makes the category filter true for every row, so products from all categories are returned instead of just one.",
    remediation:
      "Parse the category ID as an integer and reject non-integer input, and always use a parameterized query regardless.",
  },

  handle(req: Request) {
    const catId = typeof req.query.catId === "string" ? req.query.catId : "1";
    const query = `SELECT id, name, description, price FROM lab_products WHERE category_id = ${catId} AND is_hidden = 0`;

    try {
      const rows = rawDb.prepare(query).all() as unknown[];
      const exploited = rows.length >= totalVisibleProducts() && totalVisibleProducts() > 1;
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
