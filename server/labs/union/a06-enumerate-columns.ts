import type { Request } from "express";
import { rawDb } from "../../db/client";
import { realColumnNames } from "../helpers";
import type { LabDefinition } from "../types";

/**
 * A06 — Enumerating Columns
 * Final step of the schema-enumeration arc: having found the `lab_users`
 * table name (A04/A05), determine its actual column names using SQLite's
 * pragma_table_info table-valued function.
 */
export const a06EnumerateColumns: LabDefinition = {
  id: "a06-enumerate-columns",
  title: "Order Detail Lookup",
  category: "UNION SQL Injection",
  difficulty: "advanced",
  inputContext: "GET parameter (?orderId=)",
  interactionSpec: {
    method: "GET",
    uiPersona: "dataConsole",
    fields: [{ key: "orderId", label: "Order ID", location: "query", placeholder: "e.g. 0" }],
  },
  objective: "Now that you know lab_users exists, find out its real column names — you'll need them for further extraction.",
  description: "Same endpoint again. This time, target the structure of a specific table you already know exists.",
  xp: 230,
  status: "available",
  hints: [
    "SQLite exposes column metadata through a special table-valued function.",
    "pragma_table_info('table_name') returns each column's name, type, and other details as rows.",
    "Try: 0 UNION SELECT 1, name, type FROM pragma_table_info('lab_users') -- ",
  ],
  solution: {
    vulnerableQuery: "SELECT id, item_summary, tracking_code FROM lab_orders WHERE id = ${input}",
    safeQuery: "SELECT id, item_summary, tracking_code FROM lab_orders WHERE id = ?",
    rootCause: "The same unvalidated order ID allows calling SQLite's pragma_table_info() as a table-valued function inside a UNION.",
    explanation:
      "`pragma_table_info('lab_users')` returns one row per column with its real name and declared type — revealing fields like `password` and `role` that were never exposed by any legitimate endpoint.",
    remediation: "Parameterize the query, and don't expose a database connection with permission to read schema/pragma information it doesn't need.",
  },

  handle(req: Request) {
    const idRaw = typeof req.query.orderId === "string" ? req.query.orderId : "1";
    const query = `SELECT id, item_summary, tracking_code FROM lab_orders WHERE id = ${idRaw}`;

    try {
      const rows = rawDb.prepare(query).all() as { item_summary: string }[];
      const realColumns = realColumnNames("lab_users");
      // A generic column name like "id" appears everywhere, so require a
      // more distinctive one to count as genuine confirmation.
      const distinctive = realColumns.filter((c) => !["id"].includes(c));
      const exploited = rows.some((r) => distinctive.includes(r.item_summary));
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
