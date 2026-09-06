import type { Request } from "express";
import { rawDb } from "../../db/client";
import type { LabDefinition } from "../types";

/**
 * A02 — Role-Based Authentication SQL Injection
 * The login itself is fully parameterized and safe. But after logging in,
 * the app looks up the access level for a "requested role" using raw
 * concatenation — a realistic pattern where one part of a flow is fixed
 * and an adjacent part isn't.
 */
export const a02RoleBasedAuth: LabDefinition = {
  id: "a02-role-based-auth",
  title: "Account Sign-In With Role Authorization",
  category: "Authentication SQL Injection",
  difficulty: "advanced",
  inputContext: "POST body (requestedRole)",
  interactionSpec: {
    method: "POST",
    fields: [
      { key: "username", label: "Username", location: "body", placeholder: "alice" },
      { key: "password", label: "Password", location: "body", placeholder: "alice123" },
      { key: "requestedRole", label: "Requested role", location: "body", placeholder: "user" },
    ],
  },
  objective:
    "Log in with the valid account alice / alice123 (this part is fully safe), then escalate your requested role to the hidden 'superadmin' permission level via the role lookup.",
  description: "The login check itself can't be bypassed — focus on what happens with your role request after you're in.",
  xp: 220,
  status: "available",
  hints: [
    "Confirm the login fields themselves are safe — quotes there won't do anything unexpected.",
    "The role lookup that runs after a successful login filters out anything above access level 10 — that filter is where the real vulnerability is.",
    "Try requestedRole: admin' OR '1'='1' -- ",
  ],
  solution: {
    vulnerableQuery: "SELECT role_name, access_level FROM lab_role_permissions WHERE role_name = '${input}' AND access_level <= 10",
    safeQuery: "SELECT role_name, access_level FROM lab_role_permissions WHERE role_name = ? AND access_level <= 10",
    rootCause:
      "The login credentials are properly bound, but the follow-up role-permission lookup concatenates the requested role directly into the query.",
    explanation:
      "`admin' OR '1'='1' -- ` closes the string, adds an always-true condition, and comments out the `access_level <= 10` cap, revealing the hidden 'superadmin' permission (level 999) that no legitimate role request should ever be able to reach.",
    remediation: "Parameterize every query in the flow, not just the authentication step — a secure login doesn't make the rest of the request safe.",
  },

  handle(req: Request) {
    const username = typeof req.body?.username === "string" ? req.body.username : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const requestedRole = typeof req.body?.requestedRole === "string" ? req.body.requestedRole : "user";

    // Step 1: fully safe, parameterized authentication.
    const authRow = rawDb
      .prepare("SELECT id, username, role FROM lab_users WHERE username = ? AND password = ?")
      .get(username, password) as { id: number; username: string; role: string } | undefined;

    if (!authRow) {
      return { result: { error: "Invalid credentials." }, executedQuery: "SELECT ... WHERE username = ? AND password = ? -- (parameterized)" };
    }

    // Step 2: vulnerable — the requested role is concatenated directly.
    const query = `SELECT role_name, access_level FROM lab_role_permissions WHERE role_name = '${requestedRole}' AND access_level <= 10`;

    try {
      const permissionRows = rawDb.prepare(query).all() as { role_name: string; access_level: number }[];
      const exploited = permissionRows.some((r) => r.role_name === "superadmin");
      return {
        result: { loggedInAs: authRow.username, permissions: permissionRows },
        executedQuery: query,
        ...(exploited ? { exploited: true } : {}),
      };
    } catch (err) {
      return {
        result: { loggedInAs: authRow.username, permissions: [] },
        executedQuery: query,
        error: err instanceof Error ? err.message : "Query error",
      };
    }
  },

  reset() {},
};
