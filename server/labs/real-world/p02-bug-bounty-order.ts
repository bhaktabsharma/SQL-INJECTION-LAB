import type { Request } from "express";
import { rawDb } from "../../db/client";
import { realUserPasswords } from "../helpers";
import type { LabDefinition } from "../types";

function isBlocked(input: string): boolean {
  return input.includes(" ");
}

/**
 * P02 — Bug-Bounty Style Order Lookup
 * A realistic WAF-style filter blocks the space character entirely —
 * a real technique some naive filters use. SQL doesn't require spaces
 * between most tokens as long as something delimits them, and SQLite
 * comments (block-style, no space needed) work perfectly as zero-width separators.
 */
export const p02BugBountyOrder: LabDefinition = {
  id: "p02-bug-bounty-order",
  title: "Order Tracking by Code",
  category: "Real-World Scenarios",
  difficulty: "pro",
  inputContext: "GET parameter (?code=) + filter",
  interactionSpec: {
    method: "GET",
    uiPersona: "storefront",
    fields: [{ key: "code", label: "Tracking code", location: "query", placeholder: "e.g. TRK-88213" }],
  },
  objective: "Extract real user credentials through this order lookup. A filter blocks every space character in your input — no exceptions.",
  description: "Real tracking codes look like TRK-XXXXX. The lookup itself has no other protection at all.",
  xp: 450,
  status: "available",
  hints: [
    "Confirm the filter is real: any payload containing a plain space gets rejected outright.",
    "SQL doesn't strictly need spaces between tokens if something else separates them — SQLite's comment syntax can stand in for whitespace.",
    "Replace every space in your usual UNION payload with /**/ instead.",
  ],
  solution: {
    vulnerableQuery: "SELECT item_summary, tracking_code FROM lab_orders WHERE tracking_code = '${input}'",
    safeQuery: "SELECT item_summary, tracking_code FROM lab_orders WHERE tracking_code = ?",
    rootCause: "The tracking code is concatenated directly, and the filter's only protection is blocking the literal space character.",
    explanation:
      "`x'UNION/**/SELECT/**/username,password/**/FROM/**/lab_users--` contains no spaces at all — every separator is a zero-width `/**/` comment instead, which SQLite treats identically to whitespace for tokenizing purposes.",
    remediation: "Filtering a single character is never sufficient — parameterize the query so whitespace-based tricks are irrelevant.",
  },

  handle(req: Request) {
    const code = typeof req.query.code === "string" ? req.query.code : "";

    if (isBlocked(code)) {
      return { result: [], executedQuery: undefined, error: "Request blocked: spaces are not permitted in this field." };
    }

    const query = `SELECT item_summary, tracking_code FROM lab_orders WHERE tracking_code = '${code}'`;

    try {
      const rows = rawDb.prepare(query).all() as { item_summary: string; tracking_code: string }[];
      const realPasswords = new Set(realUserPasswords());
      const exploited = rows.some((r) => realPasswords.has(r.item_summary) || realPasswords.has(r.tracking_code));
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
