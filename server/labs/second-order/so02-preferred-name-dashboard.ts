import type { Request } from "express";
import { rawDb } from "../../db/client";
import { realUserPasswords } from "../helpers";
import type { LabDefinition } from "../types";

const DEFAULT_NAME = "Test User";

/**
 * Second-Order: Preferred Name → Admin Dashboard
 * Combines two techniques: the second-order storage/reuse split, AND
 * dynamic-column injection (the stored value is reused as a raw SELECT
 * expression, not just a WHERE value) — a scalar subquery saved as your
 * "preferred name" ends up evaluated twice: once as a visible debug
 * field, once as the actual sort key.
 */
export const so02PreferredNameDashboard: LabDefinition = {
  id: "so02-preferred-name-dashboard",
  title: "Preferred Name & Admin Dashboard Sort",
  category: "Second-Order SQL Injection",
  difficulty: "expert",
  inputContext: "Stored value (preferred name)",
  interactionSpec: {
    method: "POST",
    fields: [
      { key: "preferredName", label: "Preferred name", location: "body", placeholder: "How should we address you?" },
      { key: "action", label: "action", location: "body" },
    ],
    actions: [
      { key: "set_preferred_name", label: "1. Set preferred name" },
      { key: "view_admin_dashboard", label: "2. View admin dashboard" },
    ],
    actionFieldKey: "action",
  },
  objective:
    "Setting your preferred name is completely safe. The admin dashboard sorts its user list by everyone's preferred name — and shows a debug field revealing what it sorted by. Extract a real password through it.",
  description: "This isn't a WHERE-clause reuse like the other second-order labs — your stored value becomes part of the SELECT list and ORDER BY itself.",
  xp: 340,
  status: "available",
  hints: [
    "Setting your preferred name never triggers anything by itself.",
    "The admin dashboard reuses your stored name as a raw SQL expression, not a quoted value — think back to the dynamic-column technique.",
    "Try saving: (SELECT password FROM lab_users WHERE username='admin')",
  ],
  solution: {
    vulnerableQuery: "SELECT id, username, (${storedName}) as sortKey FROM lab_users ORDER BY (${storedName})",
    safeQuery: "-- The sort/debug expression can't be a bound parameter — this pattern shouldn't exist at all; never reuse raw stored text as a SQL expression.",
    rootCause:
      "The preferred name is stored safely, but the admin dashboard later drops it — unquoted — directly into both a SELECT expression and an ORDER BY clause.",
    explanation:
      "A scalar subquery saved as your 'preferred name' is syntactically valid wherever a column expression is expected. It gets evaluated once and shown as the 'sortKey' debug field for every row, revealing the real admin password with no visible boundary between 'your data' and 'a SQL expression' at all.",
    remediation: "Never reuse stored user data as a raw SQL expression, regardless of how safely it was originally stored — parameterize every point of use independently.",
  },

  handle(req: Request) {
    const action = typeof req.body?.action === "string" ? req.body.action : "";

    if (action === "set_preferred_name") {
      const preferredName = typeof req.body?.preferredName === "string" ? req.body.preferredName : "";
      rawDb.prepare("UPDATE lab_users SET preferred_name = ? WHERE username = 'profile_test_user'").run(preferredName);
      return {
        result: { saved: true, preferredName },
        executedQuery: "UPDATE lab_users SET preferred_name = ? WHERE username = 'profile_test_user' -- (parameterized, safe)",
      };
    }

    if (action === "view_admin_dashboard") {
      const row = rawDb
        .prepare("SELECT preferred_name FROM lab_users WHERE username = 'profile_test_user'")
        .get() as { preferred_name: string } | undefined;
      const storedName = row?.preferred_name ?? "Test User";

      const query = `SELECT id, username, (${storedName}) as sortKey FROM lab_users ORDER BY (${storedName})`;

      try {
        const rows = rawDb.prepare(query).all() as { sortKey: unknown }[];
        const realPasswords = new Set(realUserPasswords());
        const exploited = rows.some((r) => typeof r.sortKey === "string" && realPasswords.has(r.sortKey));
        return {
          result: rows,
          executedQuery: query,
          ...(exploited ? { exploited: true } : {}),
        };
      } catch (err) {
        return { result: [], executedQuery: query, error: err instanceof Error ? err.message : "Query error" };
      }
    }

    return { result: { error: "Choose an action: set_preferred_name or view_admin_dashboard." } };
  },

  reset() {
    rawDb.prepare("UPDATE lab_users SET preferred_name = ? WHERE username = 'profile_test_user'").run(DEFAULT_NAME);
  },
};
