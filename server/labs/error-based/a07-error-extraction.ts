import type { Request } from "express";
import { rawDb } from "../../db/client";
import type { LabDefinition } from "../types";

/**
 * A07 — Error Message Extraction
 * SQLite is deliberately terse and doesn't embed extracted data values in
 * error text the way some other databases do — so genuine "error-based"
 * technique here is schema CONFIRMATION via error vs. success, not value
 * extraction. A reporting dashboard lets you pick which table to summarize;
 * the table name is used directly as a raw identifier (a very real bug,
 * since identifiers can't be bound parameters even in prepared statements).
 */
export const a07ErrorExtraction: LabDefinition = {
  id: "a07-error-extraction",
  title: "Internal Table Summary Tool",
  category: "Error-Based SQL Injection",
  difficulty: "advanced",
  inputContext: "GET parameter (?view=)",
  interactionSpec: {
    method: "GET",
    uiPersona: "dataConsole",
    fields: [{ key: "view", label: "Report table name", location: "query", placeholder: "e.g. lab_products" }],
  },
  objective:
    "This reporting dashboard lets you pick which table to summarize by name. There's a real internal table, never referenced anywhere else in this app, whose existence you can only confirm through the database's own errors. Find it.",
  description: "Valid table names return a row count. Invalid ones return the database's real error message.",
  xp: 230,
  status: "available",
  hints: [
    "Try a table name you know exists, like lab_products, then try one that doesn't — compare the two responses.",
    "This isn't about extracting values from the error text — SQLite doesn't do that. It's about using success vs. error as a yes/no signal.",
    "Think about what other internal tables this app might have that aren't shown on the dashboard, and try guessing their names directly.",
  ],
  solution: {
    vulnerableQuery: "SELECT COUNT(*) as c FROM ${input}",
    safeQuery: "-- Table names can't be bound parameters — validate against an allowlist of known table names instead.",
    rootCause:
      "The table name is inserted directly as a raw SQL identifier. Since prepared-statement placeholders can only bind values (not identifiers), a naive implementation skips validation entirely.",
    explanation:
      "Submitting a nonexistent name produces a genuine `no such table` error, while a real name succeeds with a count — this success/error distinction alone confirms the existence of the internal `lab_internal_audit` table, which no visible feature ever mentions.",
    remediation: "Validate the table name against a strict allowlist of known-safe values before using it in any query, since it can never be safely parameterized directly.",
  },

  handle(req: Request) {
    const view = typeof req.query.view === "string" ? req.query.view : "lab_products";
    const query = `SELECT COUNT(*) as c FROM ${view}`;

    try {
      const row = rawDb.prepare(query).get() as { c: number };
      const exploited = view.trim() === "lab_internal_audit";
      return {
        result: { table: view, count: row.c },
        executedQuery: query,
        ...(exploited ? { exploited: true } : {}),
      };
    } catch (err) {
      return { result: null, executedQuery: query, error: err instanceof Error ? err.message : "Query error" };
    }
  },

  reset() {},
};
