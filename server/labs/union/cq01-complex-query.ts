import type { Request } from "express";
import { rawDb } from "../../db/client";
import type { LabDefinition } from "../types";

/**
 * Complex Query SQL Injection (nested subquery)
 * The injection point sits inside a subquery nested within an IN(...)
 * clause. The usual comment-based shortcut actually FAILS here — it
 * leaves a dangling unclosed parenthesis — forcing the learner to
 * manually close the subquery's paren themselves and structure a real
 * OR condition, a genuinely different skill than every comment-based
 * bypass used elsewhere in this lab.
 */
export const cq01ComplexQuery: LabDefinition = {
  id: "cq01-complex-query",
  title: "Member-Only Catalog Filter",
  category: "Advanced SQL Injection",
  difficulty: "advanced",
  inputContext: "GET parameter (?catId=)",
  interactionSpec: {
    method: "GET",
    uiPersona: "storefront",
    fields: [{ key: "catId", label: "Category ID", location: "query", placeholder: "e.g. 1" }],
  },
  objective:
    "There's an internal product hidden from every listing. Reveal it through this nested subquery filter — your usual comment trick won't work here.",
  description: "This filter uses a subquery inside an IN(...) clause rather than a simple WHERE condition.",
  xp: 260,
  status: "available",
  hints: [
    "Try your usual `--` comment approach first — read the error carefully.",
    "The comment fails because it leaves a parenthesis unclosed. Count the parentheses in a normal request and think about what you'd need to close yourself.",
    "Try closing the subquery early and adding your own condition: 1) OR (1=1",
  ],
  solution: {
    vulnerableQuery: "SELECT id, name, description, price FROM lab_products WHERE id IN (SELECT id FROM lab_products WHERE category_id = ${input} AND is_hidden = 0)",
    safeQuery: "SELECT id, name, description, price FROM lab_products WHERE id IN (SELECT id FROM lab_products WHERE category_id = ? AND is_hidden = 0)",
    rootCause: "The category ID sits inside a nested subquery with its own parenthesis scope — a trailing comment can't reach past the subquery's unclosed paren without breaking the statement.",
    explanation:
      "`1) OR (1=1` closes the subquery's parenthesis early (matching category 1, with no hidden-item filter now attached to it), then opens a new parenthesized `(1=1 AND is_hidden = 0)` disjunct using the template's own trailing text. The first disjunct's early closure means it never picks up the hidden-item filter at all, so the internal product — which shares category 1 — is included.",
    remediation: "Parameterize the query regardless of how deeply nested it is — structural complexity doesn't add security, it just changes which bypass technique works.",
  },

  handle(req: Request) {
    const catId = typeof req.query.catId === "string" ? req.query.catId : "1";
    const query = `SELECT id, name, description, price FROM lab_products WHERE id IN (SELECT id FROM lab_products WHERE category_id = ${catId} AND is_hidden = 0)`;

    try {
      const rows = rawDb.prepare(query).all() as { id: number }[];
      const hiddenRow = rawDb.prepare("SELECT id FROM lab_products WHERE is_hidden = 1").get() as
        | { id: number }
        | undefined;
      const exploited = !!hiddenRow && rows.some((r) => r.id === hiddenRow.id);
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
