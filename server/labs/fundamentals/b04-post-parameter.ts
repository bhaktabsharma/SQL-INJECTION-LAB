import type { Request } from "express";
import { rawDb } from "../../db/client";
import type { LabDefinition } from "../types";

/**
 * B04 — POST Parameter SQL Injection
 * A signup form checks username availability via a POST body field. Since
 * usernames are unique, a legitimate check can only ever match zero or one
 * row — more than one row proves the WHERE clause was subverted.
 */
export const b04PostParameter: LabDefinition = {
  id: "b04-post-parameter",
  title: "POST Parameter SQL Injection",
  category: "Fundamentals",
  difficulty: "beginner",
  inputContext: "POST body (username)",
  interactionSpec: {
    method: "POST",
    uiPersona: "contactForm",
    fields: [{ key: "username", label: "Desired username", location: "body", placeholder: "e.g. newuser" }],
  },
  objective:
    "This signup form checks whether a username is already taken. Usernames are unique — find a way to make the check return more than one existing account at once.",
  description: "POST body field, checked against existing accounts before allowing signup.",
  xp: 100,
  status: "available",
  hints: [
    "This field is inserted into a string comparison, just like the search box in B01 — but sent as a POST body field instead of a URL parameter.",
    "Since usernames are unique, seeing more than one result proves the query itself was changed.",
    "Try: ' OR '1'='1",
  ],
  solution: {
    vulnerableQuery: "SELECT id, username FROM lab_users WHERE username = '${input}'",
    safeQuery: "SELECT id, username FROM lab_users WHERE username = ?",
    rootCause:
      "The submitted username is concatenated directly into a string equality check without parameterization.",
    explanation:
      "`' OR '1'='1` closes the string early and appends a condition that is true for every row, so the 'availability check' returns every existing user instead of at most one.",
    remediation:
      "Use a parameterized query for the equality check, and never build SQL by string concatenation even for simple existence checks.",
  },

  handle(req: Request) {
    const username = typeof req.body?.username === "string" ? req.body.username : "";
    const query = `SELECT id, username FROM lab_users WHERE username = '${username}'`;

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
