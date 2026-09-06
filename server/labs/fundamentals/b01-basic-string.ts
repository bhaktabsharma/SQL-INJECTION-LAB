import type { Request } from "express";
import { rawDb } from "../../db/client";
import { totalVisibleProducts } from "../helpers";
import type { LabDefinition } from "../types";

/**
 * B01 — Basic String-Based SQL Injection
 * The search box builds a query by directly concatenating user input into
 * a LIKE clause. A single quote breaks out of the string literal, letting
 * the learner alter the query logic (e.g. UNION in extra rows, or force
 * every product to return with `' OR '1'='1`).
 */
export const b01BasicString: LabDefinition = {
  id: "b01-basic-string",
  title: "Basic String-Based SQL Injection",
  category: "Fundamentals",
  difficulty: "beginner",
  inputContext: "GET parameter (?q=)",
  objective:
    "The product search box is vulnerable. Find a way to make the search return every product in the catalog, including one that shouldn't normally appear in search results.",
  description:
    "This is a small online store's product search. Try searching for a normal term first, then start probing how the search field behaves with unusual characters.",
  xp: 100,
  status: "available",
  interactionSpec: {
    method: "GET",
    uiPersona: "storefront",
    fields: [{ key: "q", label: "Search term", location: "query", placeholder: "e.g. Keyboard" }],
  },
  hints: [
    "Try searching for a single quote character ( ' ) on its own and see what happens to the response.",
    "The search box is likely wrapped in single quotes inside a SQL LIKE clause — think about how to close that string early.",
    "A classic technique to make every row match is to inject a condition that's always true, e.g. something like: ' OR '1'='1",
  ],
  solution: {
    vulnerableQuery: `SELECT id, name, description, price FROM lab_products WHERE name LIKE '%${"${input}"}%'`,
    safeQuery:
      "SELECT id, name, description, price FROM lab_products WHERE name LIKE '%' || ? || '%'  -- parameterized",
    rootCause:
      "The search term is concatenated directly into the SQL string instead of being passed as a bound parameter, so any quote characters in the input change the query's structure rather than being treated as literal text.",
    explanation:
      "Submitting a payload like `' OR '1'='1` closes the LIKE string early and appends an always-true condition, so the WHERE clause matches every row in the table regardless of the original search term.",
    remediation:
      "Use parameterized queries / prepared statements for all user-controlled values, and never build SQL by string concatenation. An ORM or query builder with bound parameters (as used elsewhere in this app's safe tables) prevents this entire class of bug.",
  },

  handle(req: Request) {
    const q = typeof req.query.q === "string" ? req.query.q : "";

    // INTENTIONALLY VULNERABLE: raw string concatenation into SQL.
    const query = `SELECT id, name, description, price FROM lab_products WHERE name LIKE '%${q}%'`;

    try {
      const rows = rawDb.prepare(query).all() as unknown[];
      // Data-driven success check: a single legitimate search term can never
      // legitimately match every non-hidden product at once with this seed
      // data, so returning all of them proves the WHERE clause was altered.
      // Empty search terms trivially match LIKE '%%' with no injection at
      // all — require genuine (non-empty) input alongside the row-count
      // signal to avoid a false positive.
      const exploited = q.trim().length > 0 && rows.length >= totalVisibleProducts() && totalVisibleProducts() > 1;
      return {
        result: rows,
        executedQuery: query,
        ...(exploited ? { exploited: true } : {}),
      };
    } catch (err) {
      // Real SQLite error is surfaced — this is deliberate for a training lab.
      return {
        result: [],
        executedQuery: query,
        error: err instanceof Error ? err.message : "Unknown database error",
      };
    }
  },

  reset() {
    // This lab has no persistent per-session state to restore beyond the
    // shared seeded catalog, which is immutable for this challenge.
  },
};
