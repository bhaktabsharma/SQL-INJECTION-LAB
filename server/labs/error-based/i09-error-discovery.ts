import type { Request } from "express";
import { rawDb } from "../../db/client";
import type { LabDefinition } from "../types";

/**
 * I09 — Basic Database Error Discovery
 * A properly validated numeric field would reject non-numeric input at
 * the application layer and never let a raw database error reach the
 * client. Here, any malformed input reaches SQLite directly and its
 * real error message is returned as-is.
 */
export const i09ErrorDiscovery: LabDefinition = {
  id: "i09-error-discovery",
  title: "Product Quick-Check",
  category: "Error-Based SQL Injection",
  difficulty: "intermediate",
  inputContext: "GET parameter (?id=)",
  interactionSpec: {
    method: "GET",
    uiPersona: "storefront",
    fields: [{ key: "id", label: "Product ID", location: "query", placeholder: "try something unexpected" }],
  },
  objective:
    "This ID field is supposed to only accept numbers. Prove that malformed input reaches the real database instead of being rejected safely.",
  description: "A numeric-looking field on the product page — but nothing validates it before it hits SQL.",
  xp: 150,
  status: "available",
  hints: [
    "Try sending a plain word instead of a number, like `abc` — see what comes back.",
    "A safely validated field would show a generic 'invalid ID' message, not a raw database error.",
    "Try unbalanced punctuation too, like a lone closing parenthesis: 1)",
  ],
  solution: {
    vulnerableQuery: "SELECT id, name, description, price FROM lab_products WHERE id = ${input}",
    safeQuery: "SELECT id, name, description, price FROM lab_products WHERE id = ?",
    rootCause:
      "The ID is never validated as an actual integer before being concatenated into the query, so malformed input is parsed by SQLite directly.",
    explanation:
      "Sending `abc` makes SQLite try to interpret it as a column reference (since it isn't quoted), producing a real 'no such column' error. This confirms the input reaches the database completely unfiltered — a strong signal that further injection is possible.",
    remediation:
      "Validate that the ID is a genuine integer before using it anywhere near a query, and never surface raw database error messages to the client.",
  },

  handle(req: Request) {
    const idRaw = typeof req.query.id === "string" ? req.query.id : "1";
    const query = `SELECT id, name, description, price FROM lab_products WHERE id = ${idRaw}`;

    try {
      const rows = rawDb.prepare(query).all();
      return { result: rows, executedQuery: query };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Query error";
      // A genuine raw SQLite error reaching the client at all is the proof
      // this field isn't validated before hitting the database.
      return {
        result: [],
        executedQuery: query,
        error: message,
        exploited: true,
      };
    }
  },

  reset() {},
};
