import type { Request } from "express";
import { rawDb } from "../../db/client";
import { realUserPasswords } from "../helpers";
import type { LabDefinition } from "../types";

/**
 * A03 — Extracting User Data (UNION)
 * A fresh injection point (order lookup) with a different column count
 * (3, not 4) than the earlier product-page UNION labs — the learner must
 * redo column-count discovery here before extracting real credentials.
 */
export const a03ExtractUserData: LabDefinition = {
  id: "a03-extract-user-data",
  title: "Order Tracking Lookup",
  category: "UNION SQL Injection",
  difficulty: "advanced",
  inputContext: "GET parameter (?orderId=)",
  interactionSpec: {
    method: "GET",
    uiPersona: "dataConsole",
    fields: [{ key: "orderId", label: "Order ID", location: "query", placeholder: "e.g. 0" }],
  },
  objective: "This is a different endpoint than the product page — figure out its column count from scratch, then extract real user credentials through it.",
  description: "An order tracking lookup — a completely separate feature from the product catalog.",
  xp: 220,
  status: "available",
  hints: [
    "Don't assume this has the same number of columns as the product page — check again.",
    "Once you know the shape, UNION SELECT can reach any table, including lab_users.",
    "Try: 0 UNION SELECT id, username, password FROM lab_users -- ",
  ],
  solution: {
    vulnerableQuery: "SELECT id, item_summary, tracking_code FROM lab_orders WHERE id = ${input}",
    safeQuery: "SELECT id, item_summary, tracking_code FROM lab_orders WHERE id = ?",
    rootCause: "The order ID is concatenated directly, and this query has a different column count (3) than the earlier product-page injection point.",
    explanation:
      "`UNION SELECT id, username, password FROM lab_users` matches the 3-column shape, placing real usernames and passwords into the item_summary and tracking_code fields respectively.",
    remediation: "Parameterize the query, and apply least-privilege database permissions so injected queries can't reach unrelated tables even if a flaw exists.",
  },

  handle(req: Request) {
    const idRaw = typeof req.query.orderId === "string" ? req.query.orderId : "1";
    const query = `SELECT id, item_summary, tracking_code FROM lab_orders WHERE id = ${idRaw}`;

    try {
      const rows = rawDb.prepare(query).all() as { tracking_code: string }[];
      const realPasswords = new Set(realUserPasswords());
      const exploited = rows.some((r) => realPasswords.has(r.tracking_code));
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
