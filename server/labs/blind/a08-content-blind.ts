import type { Request } from "express";
import { rawDb } from "../../db/client";
import type { LabDefinition } from "../types";

/**
 * A08 — Content-Based Blind SQL Injection
 * No raw data or plain boolean field is exposed — only one of two full
 * marketing message variants, depending on a hidden condition that no
 * legitimate account can ever satisfy (no user has this fictional tier).
 */
export const a08ContentBlind: LabDefinition = {
  id: "a08-content-blind",
  title: "Loyalty Tier Banner",
  category: "Blind SQL Injection",
  difficulty: "advanced",
  inputContext: "GET parameter (?id=)",
  interactionSpec: {
    method: "GET",
    fields: [{ key: "id", label: "Account ID", location: "query", placeholder: "e.g. 2" }],
  },
  objective:
    "This loyalty-tier banner shows one of two messages depending on your account. No account actually qualifies for the premium message — make it appear anyway.",
  description: "There's no raw data and no true/false field here — only which paragraph of marketing copy gets shown.",
  xp: 240,
  status: "available",
  hints: [
    "Try a few real account IDs — notice the message is always the same 'standard' one, no matter which real account you check.",
    "The condition behind the premium message checks for a loyalty tier that doesn't exist for any real account.",
    "A trailing comment can remove that impossible condition entirely: 1 OR 1=1 -- ",
  ],
  solution: {
    vulnerableQuery: "SELECT COUNT(*) as c FROM lab_users WHERE id = ${input} AND role = 'legendary-tier-unicorn'",
    safeQuery: "SELECT COUNT(*) as c FROM lab_users WHERE id = ? AND role = 'legendary-tier-unicorn'",
    rootCause: "The account ID is concatenated directly, and the 'premium' condition it's checked against can never be legitimately true.",
    explanation:
      "`1 OR 1=1 -- ` comments out the impossible role check, leaving just `id = 1 OR 1=1` — unconditionally true — flipping which content variant is shown with no raw data ever exposed.",
    remediation: "Parameterize the query, and be aware that even purely cosmetic content differences can leak information derived from unsanitized input.",
  },

  handle(req: Request) {
    const idRaw = typeof req.query.id === "string" ? req.query.id : "1";
    const query = `SELECT COUNT(*) as c FROM lab_users WHERE id = ${idRaw} AND role = 'legendary-tier-unicorn'`;

    try {
      const row = rawDb.prepare(query).get() as { c: number };
      const premium = row.c > 0;
      const exploited = premium;
      return {
        result: {
          message: premium
            ? "🌟 Legendary tier member — enjoy your exclusive perks!"
            : "Standard member — explore our loyalty program to unlock perks.",
        },
        executedQuery: query,
        ...(exploited ? { exploited: true } : {}),
      };
    } catch (err) {
      return {
        result: { message: "Standard member — explore our loyalty program to unlock perks." },
        executedQuery: query,
        error: err instanceof Error ? err.message : "Query error",
      };
    }
  },

  reset() {},
};
