import type { Request } from "express";
import { rawDb } from "../../db/client";
import { realUserPasswords } from "../helpers";
import type { LabDefinition } from "../types";

/**
 * API Bulk Lookup SQL Injection
 * A common real-world API pattern: fetch several records by ID in one
 * request via a JSON array. The array elements are joined directly into
 * an IN(...) clause — since JSON allows any element to be a string
 * (not just numbers), a single crafted string element is enough.
 */
export const bl01BulkLookup: LabDefinition = {
  id: "bl01-bulk-lookup",
  title: "Bulk Product Lookup API",
  category: "HTTP/API SQL Injection",
  difficulty: "expert",
  inputContext: "JSON body (ids array)",
  interactionSpec: {
    method: "POST",
    fields: [{ key: "ids", label: "ids (comma-separated, becomes a JSON array)", location: "body", placeholder: "1,2,3" }],
  },
  objective: "This bulk-fetch API takes an array of product IDs. Extract real user credentials by controlling what ends up inside that array.",
  description: "A normal request looks like { \"ids\": [1, 2, 3] } — but JSON arrays don't enforce that every element is actually a number.",
  xp: 320,
  status: "available",
  hints: [
    "Try a normal comma-separated list of numbers first to see the expected shape of a response.",
    "Each array element gets joined directly into a SQL IN(...) list — nothing stops an element from being a crafted string instead of a number.",
    "Try: 1,0) UNION SELECT id, username, password FROM lab_users -- ",
  ],
  solution: {
    vulnerableQuery: "SELECT id, name, price FROM lab_products WHERE id IN (${ids.join(',')}) AND is_hidden = 0",
    safeQuery: "SELECT id, name, price FROM lab_products WHERE id IN (${ids.map(() => '?').join(',')}) AND is_hidden = 0 -- bind each element",
    rootCause: "Each array element is joined directly into the IN(...) list with no validation that it's actually numeric.",
    explanation:
      "One crafted element — `0) UNION SELECT id, username, password FROM lab_users -- ` — closes the IN(...) list early, appends a UNION matching the 3-column shape, and comments out the trailing `AND is_hidden = 0`, extracting real credentials through what looks like an ordinary bulk-fetch endpoint.",
    remediation: "Validate every array element is genuinely numeric before use, and bind each one as a separate parameter rather than joining raw values into the query text.",
  },

  handle(req: Request) {
    const idsRaw = typeof req.body?.ids === "string" ? req.body.ids : "1,2,3";
    // Simulates a client sending { "ids": [1, 2, "0) UNION ... -- "] } —
    // accepted here as a comma-separated string field for simplicity of
    // the lab's input form, joined exactly as a real array would be.
    const query = `SELECT id, name, price FROM lab_products WHERE id IN (${idsRaw}) AND is_hidden = 0`;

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
