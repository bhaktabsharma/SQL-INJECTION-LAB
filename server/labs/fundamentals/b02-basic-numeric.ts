import type { Request } from "express";
import { rawDb } from "../../db/client";
import type { LabDefinition } from "../types";

/**
 * B02 — Basic Numeric SQL Injection
 * Product detail lookup takes a numeric ID with no quotes at all, so the
 * classic string-breakout technique doesn't apply — the learner must inject
 * directly into a numeric context instead (no quotes needed).
 */
export const b02BasicNumeric: LabDefinition = {
  id: "b02-basic-numeric",
  title: "Basic Numeric SQL Injection",
  category: "Fundamentals",
  difficulty: "beginner",
  inputContext: "GET parameter (?id=)",
  interactionSpec: {
    method: "GET",
    uiPersona: "storefront",
    fields: [{ key: "id", label: "Product ID", location: "query", placeholder: "e.g. 2" }],
  },
  objective:
    "The product detail page looks up a single product by numeric ID. Find a way to make it return more than one product from a single ID lookup.",
  description:
    "Unlike the search box, this ID field is never wrapped in quotes server-side — it's used directly in a numeric SQL context.",
  xp: 100,
  status: "available",
  hints: [
    "Try a non-numeric value like `abc` and see how the app reacts, then try appending things after a number.",
    "Since there are no quotes to escape, you don't need one — you can inject SQL keywords right after the number itself.",
    "Try something like: 1 OR 1=1",
  ],
  solution: {
    vulnerableQuery: "SELECT id, name, description, price FROM lab_products WHERE id = ${input} AND is_hidden = 0",
    safeQuery: "SELECT id, name, description, price FROM lab_products WHERE id = ? AND is_hidden = 0",
    rootCause:
      "The ID parameter is inserted directly into the query as a raw number with no validation and no bound parameter, so any SQL the attacker appends after the number becomes part of the query.",
    explanation:
      "A payload like `1 OR 1=1` turns the WHERE clause into `id = 1 OR 1=1`, which is true for every row, so all non-hidden products are returned from what should be a single-record lookup.",
    remediation:
      "Even 'numeric-looking' input must be parameterized or strictly validated (e.g. parsed as an integer and rejected if it isn't one) before being used in a query.",
  },

  handle(req: Request) {
    const idRaw = typeof req.query.id === "string" ? req.query.id : "1";

    // INTENTIONALLY VULNERABLE: numeric context, no quoting, no validation.
    const query = `SELECT id, name, description, price FROM lab_products WHERE id = ${idRaw} AND is_hidden = 0`;

    try {
      const rows = rawDb.prepare(query).all() as unknown[];
      const exploited = rows.length > 1;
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
