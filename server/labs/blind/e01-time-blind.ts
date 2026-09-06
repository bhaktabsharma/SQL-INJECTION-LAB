import type { Request } from "express";
import { rawDb } from "../../db/client";
import type { LabDefinition } from "../types";

const DELAY_THRESHOLD_MS = 400;

/**
 * E01 — Time-Based Blind SQL Injection
 * The response is always identical ({status:"ok"}) no matter what happens
 * — there's no boolean, content, or length signal at all. SQLite has no
 * SLEEP() function, so genuine delay has to come from real computational
 * work (a large recursive CTE) — meaning the only way to "fake" a delay
 * is to actually make the database do the work, which is exactly what
 * real time-based blind SQLi requires.
 */
export const e01TimeBlind: LabDefinition = {
  id: "e01-time-blind",
  title: "Platform Health Check Service",
  category: "Blind SQL Injection",
  difficulty: "expert",
  inputContext: "GET parameter (?id=)",
  interactionSpec: {
    method: "GET",
    fields: [{ key: "id", label: "Product ID", location: "query", placeholder: "e.g. 1" }],
  },
  objective:
    "This endpoint always returns the exact same response, no matter what you send — there's no data, no boolean, nothing to read. Prove you can still control the query using nothing but response time.",
  description: "SQLite has no SLEEP() function, unlike some other databases — you'll need a different way to cause a measurable delay.",
  xp: 320,
  status: "available",
  hints: [
    "Since there's no SLEEP(), you need the database to genuinely do a lot of work when your condition is true.",
    "A recursive CTE that counts to a few million is a well-known way to force real, measurable delay in SQLite.",
    "Try: 1 AND (SELECT COUNT(*) FROM (WITH RECURSIVE cnt(x) AS (SELECT 1 UNION ALL SELECT x+1 FROM cnt WHERE x<3000000) SELECT x FROM cnt))>0",
  ],
  solution: {
    vulnerableQuery: "SELECT id FROM lab_products WHERE id = ${input}",
    safeQuery: "SELECT id FROM lab_products WHERE id = ?",
    rootCause: "The ID is concatenated directly, and the response reveals absolutely nothing about the query's outcome except how long it took.",
    explanation:
      "A recursive CTE counting to several million forces SQLite to do real, measurable work before returning — if that work only happens when your injected condition is true, the response delay itself becomes a genuine true/false signal, with zero data ever exposed.",
    remediation: "Parameterize the query. Timing side-channels are notoriously hard to fully eliminate, but they require an actual injection point to exist in the first place.",
  },

  handle(req: Request) {
    const idRaw = typeof req.query.id === "string" ? req.query.id : "1";
    const query = `SELECT id FROM lab_products WHERE id = ${idRaw}`;

    const start = Date.now();
    try {
      rawDb.prepare(query).all();
      const elapsedMs = Date.now() - start;
      const exploited = elapsedMs >= DELAY_THRESHOLD_MS;
      return {
        result: { status: "ok" },
        executedQuery: query,
        ...(exploited ? { exploited: true } : {}),
      };
    } catch (err) {
      return { result: { status: "ok" }, executedQuery: query, error: err instanceof Error ? err.message : "Query error" };
    }
  },

  reset() {},
};
