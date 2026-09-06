import type { Request } from "express";
import { rawDb } from "../../db/client";
import { naiveEscape } from "../helpers";
import type { LabDefinition } from "../types";

/**
 * I03 — Username-Only SQL Injection
 * The password field has single quotes doubled before being inserted
 * (a narrow but real "we escaped this one" fix) — genuinely safe from
 * injection. The username field has no such treatment at all, so a
 * comment-based bypass through username alone fully defeats the login,
 * regardless of what's in the (safe) password field.
 */
export const i03UsernameOnly: LabDefinition = {
  id: "i03-username-only",
  title: "Username-Only SQL Injection",
  category: "Authentication SQL Injection",
  difficulty: "intermediate",
  inputContext: "POST body (username)",
  interactionSpec: {
    method: "POST",
    fields: [
      { key: "username", label: "Username", location: "body", placeholder: "admin" },
      { key: "password", label: "Password (this field is properly escaped)", location: "body", placeholder: "anything" },
    ],
  },
  objective:
    "The password field on this login has been patched against SQL injection. The username field hasn't. Log in as admin anyway.",
  description: "Try injecting into the password field first — confirm it's actually safe — then focus on the username field.",
  xp: 150,
  status: "available",
  hints: [
    "Try a single quote in the password field alone — notice it doesn't break anything, because it's being escaped before use.",
    "The username field has no such protection — think about how to make the rest of the query irrelevant.",
    "SQL comments erase everything after them: admin' -- ",
  ],
  solution: {
    vulnerableQuery: "SELECT id, username, role FROM lab_users WHERE username = '${username}' AND password = '${escaped(password)}'",
    safeQuery: "SELECT id, username, role FROM lab_users WHERE username = ? AND password = ?",
    rootCause:
      "The password field's single quotes are doubled before insertion, neutralizing injection there — but the username field receives no equivalent treatment at all.",
    explanation:
      "`admin' -- ` closes the username string and comments out everything after it, including the entire password check — so the query becomes just `username = 'admin'`, regardless of what the (safe) password field contains.",
    remediation:
      "Partial fixes are dangerous — every field reaching a query needs the same protection (ideally full parameterization for all of them, not ad-hoc escaping for some).",
  },

  handle(req: Request) {
    const username = typeof req.body?.username === "string" ? req.body.username : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const query = `SELECT id, username, role FROM lab_users WHERE username = '${username}' AND password = '${naiveEscape(password)}'`;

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
