import type { Request } from "express";
import { rawDb } from "../../db/client";
import type { LabDefinition } from "../types";

const VAULT_MARKER = "VAULT-9f2b-VERIFIED";

/**
 * P01 — Multi-Step Investigation
 * A feedback form with three fields. Two are fully parameterized (a
 * genuine duplicate-check on name, a format check on email); only the
 * message field — used in a "spam similarity" check — is vulnerable.
 * The learner has to find which field misbehaves, determine its column
 * count, enumerate the schema to find a table that's never referenced
 * anywhere else in the app, and extract its contents.
 */
export const p01MultiStepInvestigation: LabDefinition = {
  id: "p01-multi-step",
  title: "Customer Feedback Intake",
  category: "Real-World Scenarios",
  difficulty: "pro",
  inputContext: "POST body (name, email, message)",
  interactionSpec: {
    method: "POST",
    uiPersona: "contactForm",
    fields: [
      { key: "name", label: "Name", location: "body", placeholder: "Your name" },
      { key: "email", label: "Email", location: "body", placeholder: "you@example.com" },
      { key: "message", label: "Message", location: "body", placeholder: "Your feedback" },
    ],
  },
  objective:
    "This feedback form has three fields. Only one is actually vulnerable — find it, work out its query's shape, then locate and extract the contents of a table that isn't referenced anywhere else in this entire application.",
  description: "No other hints about which field or what table — this one's genuinely black-box. Test methodically.",
  xp: 450,
  status: "available",
  hints: [
    "Try a lone quote character in each field, one at a time, and compare how the response for each field changes.",
    "Once you've found the vulnerable one, you'll need to determine its column count before anything else will work.",
    "The table you're after won't turn up by guessing common names — you'll need to enumerate sqlite_master to find it.",
  ],
  solution: {
    vulnerableQuery: "SELECT id FROM lab_feedback WHERE message LIKE '%${input}%'",
    safeQuery: "SELECT id FROM lab_feedback WHERE message LIKE '%' || ? || '%'",
    rootCause:
      "The name and email fields are both fully parameterized. Only the message field — used by a 'spam similarity' check — concatenates its input directly into a query.",
    explanation:
      "The vulnerable query selects a single column, so `UNION SELECT name FROM sqlite_master WHERE type='table'` (also 1 column) enumerates every table, revealing `lab_pro_vault` — a table with no legitimate feature anywhere in the app. From there, `UNION SELECT secret_value FROM lab_pro_vault` extracts its contents directly.",
    remediation: "Parameterize every field reaching a query, even ones that seem like 'just' a similarity or spam check — and don't assume undocumented tables are safe from discovery.",
  },

  handle(req: Request) {
    const name = typeof req.body?.name === "string" ? req.body.name : "";
    const email = typeof req.body?.email === "string" ? req.body.email : "";
    const message = typeof req.body?.message === "string" ? req.body.message : "";

    // SAFE: fully parameterized duplicate/format checks.
    let nameCheck: unknown;
    try {
      nameCheck = rawDb.prepare("SELECT id FROM lab_feedback WHERE name = ?").all(name);
    } catch (err) {
      nameCheck = { error: err instanceof Error ? err.message : "error" };
    }

    let emailCheck: unknown;
    try {
      emailCheck = rawDb.prepare("SELECT id FROM lab_feedback WHERE email = ?").all(email);
    } catch (err) {
      emailCheck = { error: err instanceof Error ? err.message : "error" };
    }

    // VULNERABLE: the "spam similarity" check.
    const query = `SELECT id FROM lab_feedback WHERE message LIKE '%${message}%'`;
    let messageCheck: unknown;
    let exploited = false;
    let queryError: string | undefined;
    try {
      const rows = rawDb.prepare(query).all() as Record<string, unknown>[];
      messageCheck = rows;
      exploited = rows.some((r) => Object.values(r).includes(VAULT_MARKER));
    } catch (err) {
      queryError = err instanceof Error ? err.message : "error";
      messageCheck = { error: queryError };
    }

    return {
      result: { nameCheck, emailCheck, messageCheck },
      executedQuery: query,
      error: queryError,
      ...(exploited ? { exploited: true } : {}),
    };
  },

  reset() {},
};
