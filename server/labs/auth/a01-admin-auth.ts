import type { Request } from "express";
import { rawDb } from "../../db/client";
import type { LabDefinition } from "../types";

/**
 * A01 — Admin Authentication SQL Injection
 * No login form here — access is granted purely by presenting a session
 * token, looked up directly. No real admin token is ever seeded, so the
 * only way in is forging a session row via UNION SELECT.
 */
export const a01AdminAuth: LabDefinition = {
  id: "a01-admin-auth",
  title: "Admin Console Session Verification",
  category: "Authentication SQL Injection",
  difficulty: "advanced",
  inputContext: "POST body (session token)",
  interactionSpec: {
    method: "POST",
    fields: [{ key: "token", label: "Session token", location: "body", placeholder: "e.g. sess_..." }],
  },
  objective:
    "This admin console checks access purely by session token lookup — there's no login form, and no real admin token exists anywhere. Gain admin access anyway.",
  description: "Two real (non-admin) session tokens exist for testing purposes, if you want to confirm the endpoint's normal behavior first.",
  xp: 220,
  status: "available",
  hints: [
    "This lookup selects several columns — you've already learned how to figure out how many with ORDER BY or trial and error.",
    "Since no real admin session exists to find, you'll need to fabricate one rather than steal one.",
    "Try: x' UNION SELECT 'forged','admin','admin',1 -- ",
  ],
  solution: {
    vulnerableQuery: "SELECT session_token, username, role, expires_valid FROM lab_admin_sessions WHERE session_token = '${input}'",
    safeQuery: "SELECT session_token, username, role, expires_valid FROM lab_admin_sessions WHERE session_token = ?",
    rootCause: "Session tokens are looked up via raw string concatenation, and there's no real admin session to discover — only to forge.",
    explanation:
      "`UNION SELECT 'forged','admin','admin',1` matches the required 4-column shape and fabricates an entirely synthetic session row with role 'admin', which the app accepts as valid since it never verifies the row actually came from a real login.",
    remediation: "Parameterize the lookup, and never trust a session's legitimacy based solely on a query returning a row — verify it was actually issued by your own auth system.",
  },

  handle(req: Request) {
    const token = typeof req.body?.token === "string" ? req.body.token : "";
    const query = `SELECT session_token, username, role, expires_valid FROM lab_admin_sessions WHERE session_token = '${token}'`;

    try {
      const rows = rawDb.prepare(query).all() as { role: string; session_token: string }[];
      const realTokens = new Set(
        (rawDb.prepare("SELECT session_token FROM lab_admin_sessions").all() as { session_token: string }[]).map(
          (r) => r.session_token
        )
      );
      const exploited = rows.some((r) => r.role === "admin" && !realTokens.has(r.session_token));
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
