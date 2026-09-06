import type { Request } from "express";
import { rawDb } from "../../db/client";
import type { LabDefinition } from "../types";

/**
 * P04 — Black-Box API SQLi
 * A JSON API endpoint that catches every possible error internally and
 * always returns the exact same envelope shape. The only thing that ever
 * changes is one boolean field — everything else (status code, error
 * text, response structure) is completely uninformative by design.
 */
export const p04BlackboxApi: LabDefinition = {
  id: "p04-blackbox-api",
  title: "Customer Verification API",
  category: "HTTP/API SQL Injection",
  difficulty: "pro",
  inputContext: "JSON body (query.customerId)",
  interactionSpec: {
    method: "POST",
    fields: [{ key: "query.customerId", label: "query.customerId (nested JSON field)", location: "body", placeholder: "e.g. 2" }],
  },
  objective:
    "This API swallows every error and always responds with the same shape. Find the one field that ever actually changes, and use it to prove you can control the underlying query.",
  description: "No error text, no query echo, no row data — just one boolean, buried in an otherwise identical response envelope.",
  xp: 480,
  status: "available",
  hints: [
    "Send obviously malformed input first — notice the response looks completely normal regardless.",
    "There's exactly one field in the response that ever changes value at all. Find it.",
    "The underlying condition it reflects can never be true for any real customer — figure out how to make it true anyway.",
  ],
  solution: {
    vulnerableQuery: "SELECT COUNT(*) as c FROM lab_users WHERE id = ${input} AND role = 'legendary-tier-unicorn'",
    safeQuery: "SELECT COUNT(*) as c FROM lab_users WHERE id = ? AND role = 'legendary-tier-unicorn'",
    rootCause: "The customer ID is concatenated directly, and every possible error is caught and hidden behind an identical success-shaped response.",
    explanation:
      "`999 OR 1=1 -- ` makes the impossible role condition irrelevant, flipping the one field that ever changes (`flagged`) to true — with the API otherwise giving away nothing at all about what happened underneath.",
    remediation: "Parameterize the query. Suppressing errors doesn't eliminate a boolean side-channel if one still exists.",
  },

  handle(req: Request) {
    const customerIdRaw =
      req.body && typeof req.body.query === "object" && typeof req.body.query?.customerId !== "undefined"
        ? String(req.body.query.customerId)
        : "1";

    const query = `SELECT COUNT(*) as c FROM lab_users WHERE id = ${customerIdRaw} AND role = 'legendary-tier-unicorn'`;

    let flagged = false;
    try {
      const row = rawDb.prepare(query).get() as { c: number };
      flagged = row.c > 0;
    } catch {
      // Every error is fully swallowed — the black-box API never reveals
      // whether something failed.
      flagged = false;
    }

    return {
      result: { status: "processed", requestId: "req_" + Math.random().toString(36).slice(2, 10), flagged },
      executedQuery: query,
      ...(flagged ? { exploited: true } : {}),
    };
  },

  reset() {},
};
