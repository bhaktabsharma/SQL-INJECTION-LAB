import type { Request } from "express";
import { rawDb } from "../../db/client";
import { realTableNames } from "../helpers";
import type { LabDefinition } from "../types";

/**
 * A04 — Extracting Database Information (UNION)
 * Same order-lookup injection point as A03, now used to query SQLite's
 * own metadata table (sqlite_master) to enumerate the real schema.
 */
export const a04ExtractDbInfo: LabDefinition = {
  id: "a04-extract-db-info",
  title: "Order History Lookup",
  category: "UNION SQL Injection",
  difficulty: "advanced",
  inputContext: "GET parameter (?orderId=)",
  interactionSpec: {
    method: "GET",
    uiPersona: "dataConsole",
    fields: [{ key: "orderId", label: "Order ID", location: "query", placeholder: "e.g. 0" }],
  },
  objective: "Every SQLite database tracks its own schema in a special table. Use it to enumerate real table names through this endpoint.",
  description: "Same order-lookup endpoint as before — now target the database's own internal metadata instead of application data.",
  xp: 230,
  status: "available",
  hints: [
    "SQLite stores its schema in a built-in table called sqlite_master.",
    "It has a 'name' column (for table names) and a 'type' column ('table', 'index', etc).",
    "Try: 0 UNION SELECT 1, name, type FROM sqlite_master WHERE type='table' -- ",
  ],
  solution: {
    vulnerableQuery: "SELECT id, item_summary, tracking_code FROM lab_orders WHERE id = ${input}",
    safeQuery: "SELECT id, item_summary, tracking_code FROM lab_orders WHERE id = ?",
    rootCause: "The same unvalidated order ID allows querying SQLite's own schema metadata table, not just application tables.",
    explanation:
      "`sqlite_master` lists every table (and index/trigger) in the database. Selecting from it via UNION reveals real internal table names like `lab_users` or `lab_internal_audit` that were never meant to be discoverable this way.",
    remediation: "Parameterize the query, and restrict the database connection's permissions so it can't read schema metadata it doesn't need.",
  },

  handle(req: Request) {
    const idRaw = typeof req.query.orderId === "string" ? req.query.orderId : "1";
    const query = `SELECT id, item_summary, tracking_code FROM lab_orders WHERE id = ${idRaw}`;

    try {
      const rows = rawDb.prepare(query).all() as { item_summary: string; tracking_code: string }[];
      const realTables = realTableNames();
      const exploited = rows.some((r) => realTables.includes(r.item_summary) || realTables.includes(r.tracking_code));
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
