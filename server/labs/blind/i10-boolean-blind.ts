import type { Request } from "express";
import { rawDb } from "../../db/client";
import type { LabDefinition } from "../types";

/**
 * I10 — Boolean-Based Blind SQL Injection
 * The endpoint reveals no data at all — only a true/false "found" result.
 * The hidden condition (price > 99999) can never be true for any real
 * product, so any TRUE response is only possible through injection —
 * teaching that even a single bit of feedback is enough to prove and
 * exploit a vulnerability.
 */
export const i10BooleanBlind: LabDefinition = {
  id: "i10-boolean-blind",
  title: "Stock Availability Checker",
  category: "Blind SQL Injection",
  difficulty: "intermediate",
  inputContext: "GET parameter (?id=)",
  interactionSpec: {
    method: "GET",
    fields: [{ key: "id", label: "Product ID", location: "query", placeholder: "e.g. 1" }],
  },
  objective:
    "This availability checker only ever returns true or false — no data. Make it return true, proving you can control the query's logic with no visible data to guide you.",
  description: "No product data is shown here at all, by design — only whether a match was 'found'.",
  xp: 170,
  status: "available",
  hints: [
    "Try a few different real product IDs first — notice the result is always false, even for products that definitely exist.",
    "There's a hidden condition in the query alongside your ID that's never true for any real product.",
    "A trailing comment can remove whatever that hidden condition is: 1 OR 1=1 -- ",
  ],
  solution: {
    vulnerableQuery: "SELECT COUNT(*) as c FROM lab_products WHERE id = ${input} AND price > 99999",
    safeQuery: "SELECT COUNT(*) as c FROM lab_products WHERE id = ? AND price > 99999",
    rootCause:
      "The ID is concatenated directly into a query whose extra condition (price > 99999) is impossible to satisfy legitimately — so the endpoint should always return false unless the query itself has been altered.",
    explanation:
      "`1 OR 1=1 -- ` comments out the impossible `price > 99999` condition entirely, leaving just `id = 1 OR 1=1`, which is unconditionally true — flipping the boolean response with no visible data ever being shown.",
    remediation:
      "Parameterize the query. Also avoid exposing even boolean-only signals derived from unsanitized input — blind channels are still exploitable.",
  },

  handle(req: Request) {
    const idRaw = typeof req.query.id === "string" ? req.query.id : "1";
    const query = `SELECT COUNT(*) as c FROM lab_products WHERE id = ${idRaw} AND price > 99999`;

    try {
      const row = rawDb.prepare(query).get() as { c: number };
      const found = row.c > 0;
      // price > 99999 is unsatisfiable by any real seeded product, so a
      // TRUE result here is only possible if the query's logic was altered.
      const exploited = found;
      return {
        result: { found },
        executedQuery: query,
        ...(exploited ? { exploited: true } : {}),
      };
    } catch (err) {
      return { result: { found: false }, executedQuery: query, error: err instanceof Error ? err.message : "Query error" };
    }
  },

  reset() {},
};
