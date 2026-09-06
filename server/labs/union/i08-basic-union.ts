import type { Request } from "express";
import { rawDb } from "../../db/client";
import { realUserPasswords } from "../helpers";
import type { LabDefinition } from "../types";

/**
 * I08 — Basic UNION Extraction
 * Puts the previous two labs together: use the known column count (4)
 * and the known displayable column (2nd, "name" slot) to pull real
 * secret data — user passwords — out through the product page.
 */
export const i08BasicUnion: LabDefinition = {
  id: "i08-basic-union",
  title: "Product Detail (API-Backed)",
  category: "UNION SQL Injection",
  difficulty: "intermediate",
  inputContext: "GET parameter (?id=)",
  interactionSpec: {
    method: "GET",
    uiPersona: "storefront",
    fields: [{ key: "id", label: "Product ID", location: "query", placeholder: "e.g. 0" }],
  },
  objective: "Use UNION to extract real user passwords from the accounts table through this product lookup.",
  description: "Same 4-column query as before — this time, pull real data from a different table entirely.",
  xp: 170,
  status: "available",
  hints: [
    "You know there are 4 columns, and the 2nd one is what actually displays.",
    "UNION SELECT can pull from a completely different table than the original query — try lab_users.",
    "Try: 0 UNION SELECT id, password, username, 1 FROM lab_users -- ",
  ],
  solution: {
    vulnerableQuery: "SELECT id, name, description, price FROM lab_products WHERE id = ${input}",
    safeQuery: "SELECT id, name, description, price FROM lab_products WHERE id = ?",
    rootCause: "The same unvalidated numeric ID allows a UNION SELECT against an entirely unrelated, sensitive table.",
    explanation:
      "`UNION SELECT id, password, username, 1 FROM lab_users` matches the required column count and places each user's real password into the 2nd column — the one this page actually renders — exposing credentials that were never meant to be shown here.",
    remediation:
      "Parameterize the query and apply least-privilege database accounts so even a successful injection can't reach unrelated tables.",
  },

  handle(req: Request) {
    const idRaw = typeof req.query.id === "string" ? req.query.id : "1";
    const query = `SELECT id, name, description, price FROM lab_products WHERE id = ${idRaw}`;

    try {
      const rows = rawDb.prepare(query).all() as { name: string }[];
      const realPasswords = new Set(realUserPasswords());
      const exploited = rows.some((r) => realPasswords.has(r.name));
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
