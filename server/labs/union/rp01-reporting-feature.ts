import type { Request } from "express";
import { rawDb } from "../../db/client";
import { realUserPasswords } from "../helpers";
import type { LabDefinition } from "../types";

/**
 * Reporting Feature SQL Injection
 * A "revenue by category" report using COUNT/SUM/GROUP BY — a realistic
 * internal analytics feature. The injection point sits before a trailing
 * GROUP BY clause (not just a WHERE filter), so a UNION payload has to
 * account for and neutralize that too, not just the WHERE condition.
 */
export const rp01ReportingFeature: LabDefinition = {
  id: "rp01-reporting-feature",
  title: "Revenue Reporting Dashboard",
  category: "Advanced SQL Injection",
  difficulty: "advanced",
  inputContext: "GET parameter (?category=)",
  interactionSpec: {
    method: "GET",
    uiPersona: "dataConsole",
    fields: [{ key: "category", label: "Category filter", location: "query", placeholder: "e.g. Books" }],
  },
  objective: "This internal revenue report groups totals by category. Extract real user credentials through it.",
  description: "An aggregate report — counts and totals, not raw rows — built from a category filter.",
  xp: 230,
  status: "available",
  hints: [
    "This query ends in a GROUP BY clause after your input — a UNION payload needs to account for that too.",
    "You already know how to comment out a trailing clause.",
    "Try: x' UNION SELECT username, 1, password FROM lab_users -- ",
  ],
  solution: {
    vulnerableQuery:
      "SELECT c.name as category, COUNT(*) as cnt, SUM(p.price) as revenue FROM lab_products p JOIN lab_categories c ON p.category_id = c.id WHERE p.is_hidden = 0 AND c.name = '${input}' GROUP BY c.name",
    safeQuery:
      "SELECT c.name as category, COUNT(*) as cnt, SUM(p.price) as revenue FROM lab_products p JOIN lab_categories c ON p.category_id = c.id WHERE p.is_hidden = 0 AND c.name = ? GROUP BY c.name",
    rootCause: "The category filter is concatenated directly, and the query has a trailing GROUP BY that a UNION payload must also neutralize.",
    explanation:
      "`x' UNION SELECT username, 1, password FROM lab_users -- ` matches the 3-column aggregate shape (category, cnt, revenue) and comments out the trailing `GROUP BY c.name`, which would otherwise cause a syntax error since it has nothing valid left to group by.",
    remediation: "Parameterize the query — aggregate/reporting features are just as exploitable as any other query, and often less scrutinized.",
  },

  handle(req: Request) {
    const category = typeof req.query.category === "string" ? req.query.category : "";
    const query = `SELECT c.name as category, COUNT(*) as cnt, SUM(p.price) as revenue FROM lab_products p JOIN lab_categories c ON p.category_id = c.id WHERE p.is_hidden = 0 AND c.name = '${category}' GROUP BY c.name`;

    try {
      const rows = rawDb.prepare(query).all() as { revenue: unknown }[];
      const realPasswords = new Set(realUserPasswords());
      const exploited = rows.some((r) => typeof r.revenue === "string" && realPasswords.has(r.revenue));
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
