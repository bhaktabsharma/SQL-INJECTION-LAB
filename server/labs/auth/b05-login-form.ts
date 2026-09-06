import type { Request } from "express";
import { rawDb } from "../../db/client";
import type { LabDefinition } from "../types";

/**
 * B05 — Login Form SQL Injection
 * Classic authentication bypass: username and password are both
 * concatenated into the WHERE clause. Commenting out the password check
 * (or adding an always-true condition) logs the attacker in as any user —
 * most interestingly, admin — without knowing their real password.
 */
export const b05LoginForm: LabDefinition = {
  id: "b05-login-form",
  title: "Login Form SQL Injection",
  category: "Authentication SQL Injection",
  difficulty: "beginner",
  inputContext: "POST body (username + password)",
  interactionSpec: {
    method: "POST",
    fields: [
      { key: "username", label: "Username", location: "body", placeholder: "admin" },
      { key: "password", label: "Password", location: "body", placeholder: "anything" },
    ],
  },
  objective:
    "Log in as the 'admin' account without knowing the real admin password.",
  description: "A standard login form — username and password fields, checked against the accounts table.",
  xp: 120,
  status: "available",
  hints: [
    "Try logging in with an obviously wrong password first and confirm it fails normally.",
    "The username field is inserted directly into the query — what happens if you comment out the rest of the query after it?",
    "SQL's `--` starts a comment. Try a username like: admin' --",
  ],
  solution: {
    vulnerableQuery: "SELECT id, username, role FROM lab_users WHERE username = '${username}' AND password = '${password}'",
    safeQuery: "SELECT id, username, role FROM lab_users WHERE username = ? AND password = ?",
    rootCause:
      "Both the username and password are concatenated directly into the SQL string, so SQL syntax in either field changes the query's actual logic.",
    explanation:
      "Submitting the username `admin' --` turns the query into `... WHERE username = 'admin' --' AND password = '...'`. Everything after `--` is a SQL comment, so the password check never happens and the app treats the request as a successful admin login.",
    remediation:
      "Use parameterized queries for both fields, and never rely on client-supplied values to construct authentication logic directly.",
  },

  handle(req: Request) {
    const username = typeof req.body?.username === "string" ? req.body.username : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const query = `SELECT id, username, role FROM lab_users WHERE username = '${username}' AND password = '${password}'`;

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
