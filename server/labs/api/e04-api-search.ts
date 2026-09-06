import type { Request } from "express";
import { rawDb } from "../../db/client";
import { realUserPasswords } from "../helpers";
import type { LabDefinition } from "../types";

/**
 * E04 — API Search SQL Injection
 * A JSON API endpoint (nested body field, structured response envelope)
 * rather than a simple form field — the same vulnerability class, but the
 * learner needs to construct a proper JSON payload with a nested filter
 * object, and this endpoint has yet another fresh column count to find.
 */
export const e04ApiSearch: LabDefinition = {
  id: "e04-api-search",
  title: "Product Search API",
  category: "HTTP/API SQL Injection",
  difficulty: "expert",
  inputContext: "JSON body (nested filters.category)",
  interactionSpec: {
    method: "POST",
    fields: [{ key: "filters.category", label: "filters.category (nested JSON field)", location: "body", placeholder: "e.g. Electronics" }],
  },
  objective: "This is a JSON search API, not a form — the vulnerable field is nested inside a 'filters' object. Extract real user credentials through it.",
  description: "Send a JSON body like { \"filters\": { \"category\": \"...\" } }. This endpoint has its own column count — don't assume it matches earlier labs.",
  xp: 320,
  status: "available",
  hints: [
    "The vulnerable value lives at filters.category in the JSON body, not at the top level.",
    "This query selects 3 columns, joined against the categories table by name.",
    "Try filters.category: x' UNION SELECT id, username, password FROM lab_users -- ",
  ],
  solution: {
    vulnerableQuery: "SELECT p.id, p.name, p.price FROM lab_products p JOIN lab_categories c ON p.category_id = c.id WHERE c.name = '${input}' AND p.is_hidden = 0",
    safeQuery: "SELECT p.id, p.name, p.price FROM lab_products p JOIN lab_categories c ON p.category_id = c.id WHERE c.name = ? AND p.is_hidden = 0",
    rootCause: "The nested JSON field is concatenated directly into the query, exactly like a simple form field would be — the JSON structure changes nothing about the underlying flaw.",
    explanation:
      "`UNION SELECT id, username, password FROM lab_users` matches the 3-column shape and places real credentials into the response's name/price fields, extracted through what looks like a normal product search API.",
    remediation: "Parameterize the query. Validate and sanitize nested JSON fields exactly as rigorously as top-level ones — nesting isn't a security boundary.",
  },

  handle(req: Request) {
    const category =
      req.body && typeof req.body.filters === "object" && typeof req.body.filters?.category === "string"
        ? req.body.filters.category
        : "";
    const query = `SELECT p.id, p.name, p.price FROM lab_products p JOIN lab_categories c ON p.category_id = c.id WHERE c.name = '${category}' AND p.is_hidden = 0`;

    try {
      const rows = rawDb.prepare(query).all() as { price: unknown }[];
      const realPasswords = new Set(realUserPasswords());
      const exploited = rows.some((r) => typeof r.price === "string" && realPasswords.has(r.price));
      return {
        result: { results: rows, meta: { count: rows.length } },
        executedQuery: query,
        ...(exploited ? { exploited: true } : {}),
      };
    } catch (err) {
      return {
        result: { results: [], meta: { count: 0 } },
        executedQuery: query,
        error: err instanceof Error ? err.message : "Query error",
      };
    }
  },

  reset() {},
};
