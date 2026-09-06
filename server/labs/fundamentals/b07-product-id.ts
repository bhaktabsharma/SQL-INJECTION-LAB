import type { Request } from "express";
import { rawDb } from "../../db/client";
import type { LabDefinition } from "../types";

/**
 * B07 — Product ID SQL Injection
 * Same numeric context as B02, but the query has a trailing
 * `AND is_hidden = 0` filter. Because AND binds tighter than OR in SQL,
 * a plain `id=1 OR 1=1` still gets filtered by the trailing condition —
 * the learner has to comment it out entirely to reveal the internal,
 * normally-invisible product.
 */
export const b07ProductId: LabDefinition = {
  id: "b07-product-id",
  title: "Product ID SQL Injection",
  category: "Fundamentals",
  difficulty: "beginner",
  inputContext: "GET parameter (?id=)",
  interactionSpec: {
    method: "GET",
    uiPersona: "storefront",
    fields: [{ key: "id", label: "Product ID", location: "query", placeholder: "e.g. 3" }],
  },
  objective:
    "There's an internal product in the catalog that's never shown through any legitimate page. Find a way to reveal it through this lookup.",
  description:
    "Product detail lookup by numeric ID — legitimate results always exclude internal/hidden items.",
  xp: 100,
  status: "available",
  hints: [
    "A plain `OR 1=1` here won't be enough — notice the query still filters on a hidden flag after your input.",
    "In SQL, AND binds tighter than OR, so `id=1 OR 1=1 AND is_hidden=0` still applies the hidden filter to your OR branch.",
    "Comment out the rest of the query instead: 1 OR 1=1 -- ",
  ],
  solution: {
    vulnerableQuery:
      "SELECT id, name, description, price, is_hidden FROM lab_products WHERE id = ${input} AND is_hidden = 0",
    safeQuery: "SELECT id, name, description, price FROM lab_products WHERE id = ? AND is_hidden = 0",
    rootCause:
      "The numeric ID is concatenated directly before a hardcoded `AND is_hidden = 0` safety filter, so an attacker who can comment out the rest of the query line defeats that filter entirely.",
    explanation:
      "The payload `1 OR 1=1 -- ` turns the query into `id = 1 OR 1=1 -- AND is_hidden = 0`. The `-- ` comments out the trailing hidden-item filter, so the query returns every product — including the one meant to stay internal.",
    remediation:
      "Never rely on a trailing filter clause for security if the preceding input isn't parameterized — a comment sequence defeats it completely. Bind all values and keep security filters independent of user-influenced query text.",
  },

  handle(req: Request) {
    const idRaw = typeof req.query.id === "string" ? req.query.id : "1";
    const query = `SELECT id, name, description, price, is_hidden FROM lab_products WHERE id = ${idRaw} AND is_hidden = 0`;

    try {
      const rows = rawDb.prepare(query).all() as { is_hidden: number }[];
      const exploited = rows.some((r) => r.is_hidden === 1);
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
