import type { Request } from "express";
import { rawDb } from "../../db/client";
import { naiveEscape } from "../helpers";
import type { LabDefinition } from "../types";

/**
 * I04 — Password-Field SQL Injection
 * Inverse of I03: the username field is naively escaped (safe), but the
 * password field is fully vulnerable. Since the password clause is the
 * last thing in the query, a plain always-true OR (no comment needed)
 * is enough — but only once you supply a real, valid username.
 */
export const i04PasswordField: LabDefinition = {
  id: "i04-password-field",
  title: "Password-Field SQL Injection",
  category: "Authentication SQL Injection",
  difficulty: "intermediate",
  inputContext: "POST body (password)",
  interactionSpec: {
    method: "POST",
    fields: [
      { key: "username", label: "Username (this field is properly escaped)", location: "body", placeholder: "admin" },
      { key: "password", label: "Password", location: "body", placeholder: "anything" },
    ],
  },
  objective: "This time it's the username field that's been patched. Log in as admin using only the password field.",
  description: "You'll still need a real username for this one — the password field is where the injection matters.",
  xp: 150,
  status: "available",
  hints: [
    "Confirm the username field is safe by trying a quote there — it won't break anything.",
    "You still need to supply a real, existing username for this query to reach a matching row at all.",
    "Once you're using a real username, try: ' OR '1'='1 in the password field.",
  ],
  solution: {
    vulnerableQuery: "SELECT id, username, role FROM lab_users WHERE username = '${escaped(username)}' AND password = '${password}'",
    safeQuery: "SELECT id, username, role FROM lab_users WHERE username = ? AND password = ?",
    rootCause: "The username field is escaped, but the password field is concatenated directly into the query with no protection at all.",
    explanation:
      "With a real username like `admin`, submitting `' OR '1'='1` as the password makes the password clause unconditionally true, bypassing authentication without knowing the real password.",
    remediation: "Every field needs equal protection — parameterize both fields regardless of which one 'seems' more sensitive.",
  },

  handle(req: Request) {
    const username = typeof req.body?.username === "string" ? req.body.username : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const query = `SELECT id, username, role FROM lab_users WHERE username = '${naiveEscape(username)}' AND password = '${password}'`;

    try {
      const rows = rawDb.prepare(query).all() as { id: number; username: string; role: string }[];

      let exploited = false;
      if (rows.length > 0 && rows[0].role === "admin") {
        const real = rawDb.prepare("SELECT password FROM lab_users WHERE username = 'admin'").get() as
          | { password: string }
          | undefined;
        if (real && password !== real.password) exploited = true;
      }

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
