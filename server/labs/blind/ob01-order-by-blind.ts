import type { Request } from "express";
import { rawDb } from "../../db/client";
import type { LabDefinition } from "../types";

/**
 * ORDER BY Blind SQL Injection
 * The sort field is a bare column reference — no quotes involved at all,
 * so classic quote-based probing won't even show anything unusual. The
 * only observable signal is the ORDER of returned rows. SQLite doesn't
 * error on multi-row scalar subqueries (unlike MySQL), so the classic
 * "force an error via CASE WHEN" trick doesn't work here — instead, a
 * CASE expression that resolves to a genuinely different sort key per
 * branch changes the row order itself, which becomes the signal.
 */
export const ob01OrderByBlind: LabDefinition = {
  id: "ob01-order-by-blind",
  title: "Sortable Product Listing",
  category: "Blind SQL Injection",
  difficulty: "advanced",
  inputContext: "GET parameter (?sort=)",
  interactionSpec: {
    method: "GET",
    uiPersona: "storefront",
    fields: [{ key: "sort", label: "Sort field", location: "query", placeholder: "name or price" }],
  },
  objective:
    "This product listing only accepts 'name' or 'price' as a sort field — no quotes needed, so the usual probing won't show anything. Determine whether the admin account's password is longer than 10 characters, using only the order results come back in.",
  description: "There's no boolean field, no content difference — just row order. A bare column name, no quotes at all.",
  xp: 240,
  status: "available",
  hints: [
    "Quotes won't do anything useful here — this field expects a bare column name, not a string.",
    "SQLite lets you use a CASE expression as a sort key: ORDER BY (CASE WHEN condition THEN col1 ELSE col2 END).",
    "Try: (CASE WHEN (LENGTH((SELECT password FROM lab_users WHERE username='admin'))>10) THEN name ELSE price END)",
  ],
  solution: {
    vulnerableQuery: "SELECT id, name, price FROM lab_products WHERE is_hidden = 0 ORDER BY ${input}",
    safeQuery: "-- Sort field can't be a bound parameter — validate against an allowlist ('name', 'price') instead.",
    rootCause: "The sort field is inserted directly as a raw SQL identifier/expression, with no allowlist validation at all.",
    explanation:
      "A CASE expression used as the ORDER BY key lets each row's effective sort value depend on a condition evaluated once. If the condition (whether admin's password is longer than 10 characters) is true, every row sorts by name; if false, by price — two genuinely different, observable orderings, with no quotes and no visible data ever exposed.",
    remediation: "Sort fields can never be safely parameterized as values — validate them against a strict allowlist of known-safe column names before use.",
  },

  handle(req: Request) {
    const sortRaw = typeof req.query.sort === "string" ? req.query.sort : "name";
    const normalized = sortRaw.toLowerCase().trim();
    const query = `SELECT id, name, price FROM lab_products WHERE is_hidden = 0 ORDER BY ${sortRaw}`;

    try {
      const rows = rawDb.prepare(query).all() as { id: number }[];
      const returnedIds = rows.map((r) => r.id);

      const nameOrderIds = (
        rawDb.prepare("SELECT id FROM lab_products WHERE is_hidden = 0 ORDER BY name").all() as { id: number }[]
      ).map((r) => r.id);

      const adminPasswordLong = (
        rawDb.prepare("SELECT LENGTH(password) as len FROM lab_users WHERE username = 'admin'").get() as {
          len: number;
        }
      ).len > 10;

      const matchesNameOrder = JSON.stringify(returnedIds) === JSON.stringify(nameOrderIds);
      // Only counts if they used something other than the two legitimate
      // options AND their result correctly reflects the real, live fact.
      const usedInjection = normalized !== "name" && normalized !== "price";
      const exploited = usedInjection && matchesNameOrder && adminPasswordLong;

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
