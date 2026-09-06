import type { Request } from "express";
import { rawDb } from "../../db/client";
import { totalVisibleProducts } from "../helpers";
import type { LabDefinition } from "../types";

/**
 * B08 — Category Parameter SQL Injection
 * The category nav passes a category NAME (string), joined against a
 * separate categories table — a different query shape (JOIN) than the
 * single-table filters used in B01/B03/B06.
 */
export const b08CategoryParameter: LabDefinition = {
  id: "b08-category-parameter",
  title: "Category Parameter SQL Injection",
  category: "Fundamentals",
  difficulty: "beginner",
  inputContext: "GET parameter (?cat=)",
  interactionSpec: {
    method: "GET",
    uiPersona: "storefront",
    fields: [{ key: "cat", label: "Category name", location: "query", placeholder: "e.g. Books" }],
  },
  objective:
    "The category navigation filters products by category name via a JOIN. Make it return products from every category at once.",
  description: "Selecting a category from the site's navigation passes its name as a GET parameter.",
  xp: 100,
  status: "available",
  hints: [
    "This query joins two tables and matches on the category's name as a string — similar breakout technique to B01, different query shape.",
    "Try a lone single quote first to confirm the string context and see the resulting error.",
    "Try: Books' OR '1'='1",
  ],
  solution: {
    vulnerableQuery:
      "SELECT p.id, p.name, p.description, p.price FROM lab_products p JOIN lab_categories c ON p.category_id = c.id WHERE c.name = '${input}' AND p.is_hidden = 0",
    safeQuery:
      "SELECT p.id, p.name, p.description, p.price FROM lab_products p JOIN lab_categories c ON p.category_id = c.id WHERE c.name = ? AND p.is_hidden = 0",
    rootCause:
      "The category name is concatenated into a string equality check inside a JOIN query without parameterization.",
    explanation:
      "`Books' OR '1'='1` closes the string early and appends an always-true condition, so the JOIN returns products from every category instead of just the one selected.",
    remediation: "Bind the category name as a parameter regardless of how many tables the query joins.",
  },

  handle(req: Request) {
    const cat = typeof req.query.cat === "string" ? req.query.cat : "";
    const query = `SELECT p.id, p.name, p.description, p.price FROM lab_products p JOIN lab_categories c ON p.category_id = c.id WHERE c.name = '${cat}' AND p.is_hidden = 0`;

    try {
      const rows = rawDb.prepare(query).all() as unknown[];
      const exploited = rows.length >= totalVisibleProducts() && totalVisibleProducts() > 1;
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
