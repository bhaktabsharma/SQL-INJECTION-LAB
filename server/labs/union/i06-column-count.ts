import type { Request } from "express";
import { rawDb } from "../../db/client";
import type { LabDefinition } from "../types";

/**
 * I06 — Determining Number of Columns
 * First step of the UNION mini-arc. The product lookup selects 4 columns.
 * A UNION SELECT with the wrong number of columns throws a genuine SQLite
 * error; the right number succeeds and — as proof — a synthetic marker
 * row (all 9999s) appears in the real result set.
 */
export const i06ColumnCount: LabDefinition = {
  id: "i06-column-count",
  title: "Product Lookup",
  category: "UNION SQL Injection",
  difficulty: "intermediate",
  inputContext: "GET parameter (?id=)",
  interactionSpec: {
    method: "GET",
    uiPersona: "storefront",
    fields: [{ key: "id", label: "Product ID", location: "query", placeholder: "e.g. 0" }],
  },
  objective:
    "Before you can extract data with UNION, you need to know how many columns the underlying query selects. Find that number.",
  description:
    "Numeric ID lookup, same shape as B02 — but this time you're laying the groundwork for a full UNION-based attack.",
  xp: 150,
  status: "available",
  hints: [
    "SQLite requires the same number of columns on both sides of a UNION — a mismatch throws a real error you can read.",
    "Try `ORDER BY N -- ` with increasing values of N; when the error disappears, you've found the column count.",
    "Once you know the count, try: 0 UNION SELECT 9999,9999,9999,9999 -- ",
  ],
  solution: {
    vulnerableQuery: "SELECT id, name, description, price FROM lab_products WHERE id = ${input}",
    safeQuery: "SELECT id, name, description, price FROM lab_products WHERE id = ?",
    rootCause: "The numeric ID is concatenated directly into the query with no validation, allowing arbitrary SQL after it.",
    explanation:
      "The base query selects 4 columns (id, name, description, price). `UNION SELECT 9999,9999,9999,9999` matches that column count exactly, so SQLite accepts it and appends a synthetic row you fully control to the real results.",
    remediation: "Parameterize the ID and validate it as a genuine integer before it ever reaches the query.",
  },

  handle(req: Request) {
    const idRaw = typeof req.query.id === "string" ? req.query.id : "1";
    const query = `SELECT id, name, description, price FROM lab_products WHERE id = ${idRaw}`;

    try {
      const rows = rawDb.prepare(query).all() as { id: number }[];
      const exploited = rows.some((r) => r.id === 9999);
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
