import type { Request } from "express";
import { rawDb } from "../../db/client";
import { totalVisibleProducts } from "../helpers";
import type { LabDefinition } from "../types";

/**
 * A09 — Response Length Blind SQL Injection
 * The actual matched products are never returned — only a count. No
 * boolean field, no message variant, just a number whose SIZE is the
 * entire signal. A legitimate single-ID lookup can only ever return 0 or
 * 1; anything larger proves the query itself was altered.
 */
export const a09LengthBlind: LabDefinition = {
  id: "a09-length-blind",
  title: "Item Count Widget",
  category: "Blind SQL Injection",
  difficulty: "advanced",
  inputContext: "GET parameter (?id=)",
  interactionSpec: {
    method: "GET",
    fields: [{ key: "id", label: "Product ID", location: "query", placeholder: "e.g. 1" }],
  },
  objective:
    "This endpoint never shows product data — only how many items matched, as a plain number. A single ID lookup should only ever return 0 or 1. Make it return more.",
  description: "No content, no true/false — just a count. Infer everything from its size.",
  xp: 240,
  status: "available",
  hints: [
    "Try a few different real and fake IDs — the count is always 0 or 1, exactly what you'd expect from an ID lookup.",
    "You don't need to see product data to prove the count can be manipulated.",
    "Try: 1 OR 1=1",
  ],
  solution: {
    vulnerableQuery: "SELECT id FROM lab_products WHERE is_hidden = 0 AND id = ${input}",
    safeQuery: "SELECT id FROM lab_products WHERE is_hidden = 0 AND id = ?",
    rootCause: "The ID is concatenated directly, and the response only ever reveals the length of the result set, never its contents.",
    explanation:
      "`1 OR 1=1` makes the condition true for every visible row, so the returned count jumps from the expected 0-or-1 up to the full visible product count — proving injection through size alone, with no data or message ever exposed.",
    remediation: "Parameterize the query. Even a bare count derived from unsanitized input is a usable side channel.",
  },

  handle(req: Request) {
    const idRaw = typeof req.query.id === "string" ? req.query.id : "1";
    const query = `SELECT id FROM lab_products WHERE is_hidden = 0 AND id = ${idRaw}`;

    try {
      const rows = rawDb.prepare(query).all() as unknown[];
      const itemCount = rows.length;
      const exploited = itemCount >= totalVisibleProducts() && totalVisibleProducts() > 1;
      return {
        result: { itemCount },
        executedQuery: query,
        ...(exploited ? { exploited: true } : {}),
      };
    } catch (err) {
      return { result: { itemCount: 0 }, executedQuery: query, error: err instanceof Error ? err.message : "Query error" };
    }
  },

  reset() {},
};
