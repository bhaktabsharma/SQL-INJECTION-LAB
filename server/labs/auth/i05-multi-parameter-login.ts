import type { Request } from "express";
import { rawDb } from "../../db/client";
import type { LabDefinition } from "../types";

/**
 * I05 — Multi-Parameter Login SQL Injection
 * Unlike I03/I04, neither field here has been patched at all — the
 * merchant portal login concatenates both username and password directly.
 * The lesson: after finding one vulnerable field, always check whether
 * others are open too rather than assuming the rest of the form is safe.
 */
export const i05MultiParameterLogin: LabDefinition = {
  id: "i05-multi-parameter-login",
  title: "Multi-Parameter Login SQL Injection",
  category: "Authentication SQL Injection",
  difficulty: "intermediate",
  inputContext: "POST body (username + password)",
  interactionSpec: {
    method: "POST",
    fields: [
      { key: "username", label: "Username", location: "body", placeholder: "merchant_portal" },
      { key: "password", label: "Password", location: "body", placeholder: "anything" },
    ],
  },
  objective:
    "This merchant portal login has no patched fields at all. Log in as the merchant account without knowing its real password.",
  description: "A separate login form for storefront merchants, built independently of the customer login.",
  xp: 160,
  status: "available",
  hints: [
    "Neither field here has been fixed — confirm that by testing each one separately.",
    "The classic username comment trick from earlier labs works exactly the same way here.",
    "Try: merchant_portal' -- as the username, with any password.",
  ],
  solution: {
    vulnerableQuery: "SELECT id, username, role FROM lab_users WHERE username = '${username}' AND password = '${password}'",
    safeQuery: "SELECT id, username, role FROM lab_users WHERE username = ? AND password = ?",
    rootCause: "Both fields are concatenated directly into the query with no protection whatsoever.",
    explanation:
      "`merchant_portal' -- ` comments out the entire password check, logging in as the merchant account regardless of the password field's contents. The password field alone (with a real username and an always-true OR) would work just as well — both fields are independently exploitable.",
    remediation: "Parameterize every field reaching a query — never assume that fixing one field is enough.",
  },

  handle(req: Request) {
    const username = typeof req.body?.username === "string" ? req.body.username : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const query = `SELECT id, username, role FROM lab_users WHERE username = '${username}' AND password = '${password}'`;

    try {
      const rows = rawDb.prepare(query).all() as { id: number; username: string; role: string }[];

      let exploited = false;
      if (rows.length > 0 && rows[0].role === "merchant") {
        const real = rawDb.prepare("SELECT password FROM lab_users WHERE username = 'merchant_portal'").get() as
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
