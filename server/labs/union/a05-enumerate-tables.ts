import type { Request } from "express";
import { rawDb } from "../../db/client";
import { realTableNames } from "../helpers";
import type { LabDefinition } from "../types";

/**
 * A05 — Enumerating Tables
 * Builds on A04 with a new technique: instead of one table name per row,
 * use group_concat to pack every table name into a single field — useful
 * when an interface (like this one) only ever shows one row clearly.
 */
export const a05EnumerateTables: LabDefinition = {
  id: "a05-enumerate-tables",
  title: "Order Summary Lookup",
  category: "UNION SQL Injection",
  difficulty: "advanced",
  inputContext: "GET parameter (?orderId=)",
  interactionSpec: {
    method: "GET",
    uiPersona: "dataConsole",
    fields: [{ key: "orderId", label: "Order ID", location: "query", placeholder: "e.g. 0" }],
  },
  objective: "Instead of one table name at a time, pull every table name in the database into a single result.",
  description: "Same endpoint as the last two labs — this time, aim for everything at once.",
  xp: 230,
  status: "available",
  hints: [
    "SQLite's group_concat() function combines many rows' values into one, separated by commas.",
    "You can use it directly on sqlite_master's name column.",
    "Try: 0 UNION SELECT 1, group_concat(name), 'x' FROM sqlite_master WHERE type='table' -- ",
  ],
  solution: {
    vulnerableQuery: "SELECT id, item_summary, tracking_code FROM lab_orders WHERE id = ${input}",
    safeQuery: "SELECT id, item_summary, tracking_code FROM lab_orders WHERE id = ?",
    rootCause: "The same unvalidated order ID allows an aggregate query against schema metadata.",
    explanation:
      "`group_concat(name)` combines every matching table name into one comma-separated string, letting you enumerate the entire schema in a single request instead of needing multiple rows.",
    remediation: "Parameterize the query — aggregate functions don't introduce the vulnerability, they just make an existing one more efficient to exploit.",
  },

  handle(req: Request) {
    const idRaw = typeof req.query.orderId === "string" ? req.query.orderId : "1";
    const query = `SELECT id, item_summary, tracking_code FROM lab_orders WHERE id = ${idRaw}`;

    try {
      const rows = rawDb.prepare(query).all() as { item_summary: string }[];
      const realTables = realTableNames();
      const hitCounts = rows.map(
        (r) => realTables.filter((t) => typeof r.item_summary === "string" && r.item_summary.includes(t)).length
      );
      const exploited = hitCounts.some((count) => count >= 3);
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
