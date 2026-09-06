import type { Request } from "express";
import { rawDb } from "../../db/client";
import { realUserPasswords } from "../helpers";
import type { LabDefinition } from "../types";

function isBlocked(input: string): boolean {
  return input.toLowerCase().includes("--");
}

/**
 * E05 — UNION with Filter Bypass
 * Combines the full UNION extraction technique with a filter blocking
 * the usual line-comment syntax. Even a syntactically valid UNION still
 * needs a trailing comment to swallow the appended `AND is_hidden = 0` —
 * the learner has to reach for block comments to complete the exploit.
 */
export const e05UnionFilterBypass: LabDefinition = {
  id: "e05-union-filter-bypass",
  title: "Restricted SKU Lookup",
  category: "Filter Bypass",
  difficulty: "expert",
  inputContext: "GET parameter (?sku=)",
  interactionSpec: {
    method: "GET",
    uiPersona: "storefront",
    fields: [{ key: "sku", label: "Product lookup ID", location: "query", placeholder: "e.g. 0" }],
  },
  objective: "Extract real user credentials via UNION through this lookup — a filter blocking '--' stands between you and completing the query.",
  description: "A numeric product lookup, filtered against the usual line-comment technique.",
  xp: 340,
  status: "available",
  hints: [
    "Confirm the filter is real — a UNION payload ending in -- will get blocked here.",
    "You still need something to swallow the trailing filter condition after your UNION SELECT, or you'll hit a syntax error.",
    "Use the block-comment style instead: /*",
  ],
  solution: {
    vulnerableQuery: "SELECT id, name, price FROM lab_products WHERE id = ${input} AND is_hidden = 0",
    safeQuery: "SELECT id, name, price FROM lab_products WHERE id = ? AND is_hidden = 0",
    rootCause: "The ID is concatenated directly, and the filter protecting it only recognizes one comment style.",
    explanation:
      "`0 UNION SELECT id, username, password FROM lab_users /* ` passes the filter (no '--' present), and the unterminated block comment silently consumes the trailing `AND is_hidden = 0`, which would otherwise cause a syntax error after the UNION's second SELECT.",
    remediation: "Parameterize the query — filters that only recognize one comment syntax provide a false sense of security.",
  },

  handle(req: Request) {
    const skuRaw = typeof req.query.sku === "string" ? req.query.sku : "1";

    if (isBlocked(skuRaw)) {
      return { result: [], executedQuery: undefined, error: "Request blocked: forbidden pattern detected." };
    }

    const query = `SELECT id, name, price FROM lab_products WHERE id = ${skuRaw} AND is_hidden = 0`;

    try {
      const rows = rawDb.prepare(query).all() as { price: unknown }[];
      const realPasswords = new Set(realUserPasswords());
      const exploited = rows.some((r) => typeof r.price === "string" && realPasswords.has(r.price));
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
