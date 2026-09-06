import type { Request } from "express";
import { rawDb } from "../../db/client";
import type { LabDefinition } from "../types";

/**
 * B10 — Hidden Parameter SQL Injection
 * Checkout includes a hidden form field (`promoTier`) that a normal user
 * never sees or edits — but it's still a POST body value the client fully
 * controls. The query also has a trailing AND active=1 filter, so — like
 * B07's numeric case — the learner needs a comment-based bypass here too,
 * this time in a string context.
 */
export const b10HiddenParameter: LabDefinition = {
  id: "b10-hidden-parameter",
  title: "Hidden Parameter SQL Injection",
  category: "Fundamentals",
  difficulty: "beginner",
  inputContext: "Hidden form field (promoTier)",
  interactionSpec: {
    method: "POST",
    uiPersona: "storefront",
    fields: [
      {
        key: "promoTier",
        label: "promoTier (normally a hidden field)",
        location: "body",
        placeholder: "standard / member / vip",
      },
    ],
  },
  objective:
    "Checkout silently submits a hidden 'promoTier' field. There's a disabled internal tier in the same table — reveal it, even though the query filters out inactive tiers.",
  description:
    "This field is never shown or editable in the real UI — it's just present in the form markup. But it's still an ordinary POST value you can send anything in.",
  xp: 120,
  status: "available",
  hints: [
    "This field isn't visible in a normal browser, but you can still send whatever value you want directly to the endpoint.",
    "The query filters `AND active = 1` after your input — a plain OR condition alone won't defeat that due to operator precedence.",
    "Comment out the trailing filter: standard' OR '1'='1' -- ",
  ],
  solution: {
    vulnerableQuery:
      "SELECT tier_name, discount_pct FROM lab_pricing_tiers WHERE tier_name = '${input}' AND active = 1",
    safeQuery: "SELECT tier_name, discount_pct FROM lab_pricing_tiers WHERE tier_name = ? AND active = 1",
    rootCause:
      "A form field being hidden from the UI provides no actual security — the server still concatenates its raw value into the query, and a trailing security filter can be commented out entirely.",
    explanation:
      "The payload `standard' OR '1'='1' -- ` closes the string, adds an always-true condition, and comments out the `AND active = 1` filter, revealing the internal 'internal-flag-tier' row that's normally excluded from every legitimate query.",
    remediation:
      "'Hidden' fields are not a security boundary — validate and parameterize them exactly like any visible input, and never assume a trailing filter clause is safe if the input before it isn't bound.",
  },

  handle(req: Request) {
    const promoTier = typeof req.body?.promoTier === "string" ? req.body.promoTier : "standard";
    const query = `SELECT tier_name, discount_pct FROM lab_pricing_tiers WHERE tier_name = '${promoTier}' AND active = 1`;

    try {
      const rows = rawDb.prepare(query).all() as { tier_name: string }[];
      const exploited = rows.some((r) => r.tier_name === "internal-flag-tier");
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
