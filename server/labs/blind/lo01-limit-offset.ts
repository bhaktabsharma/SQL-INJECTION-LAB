import type { Request } from "express";
import { rawDb } from "../../db/client";
import { totalVisibleProducts } from "../helpers";
import type { LabDefinition } from "../types";

/**
 * LIMIT/OFFSET SQL Injection
 * A pagination OFFSET is used directly in a numeric context. SQLite's
 * LIMIT/OFFSET accept full expressions, not just literals — a scalar
 * subquery there controls how many rows come back, giving a genuine
 * blind signal through a clause that has nothing to do with WHERE.
 */
export const lo01LimitOffset: LabDefinition = {
  id: "lo01-limit-offset",
  title: "Paginated Product Listing",
  category: "Blind SQL Injection",
  difficulty: "advanced",
  inputContext: "GET parameter (?offset=)",
  interactionSpec: {
    method: "GET",
    uiPersona: "storefront",
    fields: [{ key: "offset", label: "Page offset", location: "query", placeholder: "0" }],
  },
  objective:
    "There's only one page of results, so this offset is normally always 0. Confirm whether there's exactly one admin-role account, using only how many items come back.",
  description: "Numeric context, in a clause you probably haven't targeted before: LIMIT/OFFSET, not WHERE.",
  xp: 240,
  status: "available",
  hints: [
    "The offset field takes a plain number normally — try something that isn't a plain number and see what happens.",
    "SQLite's OFFSET clause accepts any expression that evaluates to a number, including a subquery.",
    "Try: (SELECT CASE WHEN ((SELECT COUNT(*) FROM lab_users WHERE role='admin')=1) THEN 0 ELSE 6 END)",
  ],
  solution: {
    vulnerableQuery: "SELECT id, name, price FROM lab_products WHERE is_hidden = 0 ORDER BY id LIMIT 6 OFFSET ${input}",
    safeQuery: "SELECT id, name, price FROM lab_products WHERE is_hidden = 0 ORDER BY id LIMIT 6 OFFSET ?",
    rootCause: "The offset is concatenated directly, and SQLite happily evaluates arbitrary expressions — including subqueries — in that position.",
    explanation:
      "The injected CASE expression evaluates a real subquery: if there's exactly one admin, OFFSET becomes 0 (all 6 products returned); otherwise it becomes 6 (skipping past all of them, 0 returned) — a genuine true/false signal read purely from row count.",
    remediation: "Parameterize LIMIT/OFFSET values, and validate them as plain non-negative integers before use regardless.",
  },

  handle(req: Request) {
    const offsetRaw = typeof req.query.offset === "string" ? req.query.offset : "0";
    const isPlainNumber = /^\d+$/.test(offsetRaw.trim());
    const query = `SELECT id, name, price FROM lab_products WHERE is_hidden = 0 ORDER BY id LIMIT 6 OFFSET ${offsetRaw}`;

    try {
      const rows = rawDb.prepare(query).all() as unknown[];
      const exploited = !isPlainNumber && rows.length === totalVisibleProducts() && totalVisibleProducts() > 1;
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
