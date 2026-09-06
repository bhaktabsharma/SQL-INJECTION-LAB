import type { Request } from "express";
import { rawDb } from "../../db/client";
import type { LabDefinition } from "../types";

const DEFAULT_NAME = "TestUser";

/**
 * P03 — SQLi Chain Scenario
 * Combines three techniques into one exploit: (1) safe, parameterized
 * storage of a display name, (2) a filter blocking `--` that only
 * applies when that stored name is reused later, and (3) a purely
 * boolean-blind signal (no data, no content — just a true/false
 * "top tier" flag) as the only observable outcome.
 */
export const p03ChainScenario: LabDefinition = {
  id: "p03-chain-scenario",
  title: "Community Leaderboard Ranking",
  category: "Real-World Scenarios",
  difficulty: "pro",
  inputContext: "Stored value (display name) + GET",
  interactionSpec: {
    method: "POST",
    fields: [
      { key: "displayName", label: "Display name", location: "body", placeholder: "Your leaderboard name" },
      { key: "action", label: "action", location: "body" },
    ],
    actions: [
      { key: "set_display_name", label: "1. Set display name" },
      { key: "check_rank", label: "2. Check top-tier status" },
    ],
    actionFieldKey: "action",
  },
  objective:
    "Setting your display name is completely safe. A separate 'top tier' check reuses it later through a filtered, purely blind query — chain all three ideas together to make that check return true.",
  description: "No account can legitimately reach top-tier status. No data is ever shown — only true or false.",
  xp: 480,
  status: "available",
  hints: [
    "Step one never triggers anything by itself, no matter what you save.",
    "Step two's query is boolean-blind — it only ever tells you true or false, nothing else.",
    "Step two also filters '--' specifically, so you'll need the block-comment style to neutralize its trailing condition.",
  ],
  solution: {
    vulnerableQuery: "SELECT COUNT(*) as c FROM lab_leaderboard WHERE display_name = '${storedName}' AND score > 999999",
    safeQuery: "SELECT COUNT(*) as c FROM lab_leaderboard WHERE display_name = ? AND score > 999999",
    rootCause:
      "The display name is stored safely, but reused unsafely in a separate, filtered, blind query — three weaknesses that each individually look minor, chained into one real exploit.",
    explanation:
      "Saving `x' OR 1=1 /* ` as the display name is inert at save time. When the top-tier check runs later, its `--` filter finds nothing to block, and the unterminated block comment consumes the impossible `AND score > 999999` condition — flipping the boolean result to true with zero data ever exposed.",
    remediation:
      "Every one of these three weaknesses is fixable in isolation (parameterize storage, parameterize reuse, avoid narrow blacklists) — real defense in depth means fixing all of them, not assuming one layer covers for another.",
  },

  handle(req: Request) {
    const action = typeof req.body?.action === "string" ? req.body.action : "";

    if (action === "set_display_name") {
      const displayName = typeof req.body?.displayName === "string" ? req.body.displayName : "";
      // SAFE: fully parameterized.
      rawDb.prepare("UPDATE lab_leaderboard SET display_name = ? WHERE username = 'pro_test_user'").run(displayName);
      return {
        result: { saved: true, displayName },
        executedQuery: "UPDATE lab_leaderboard SET display_name = ? WHERE username = 'pro_test_user' -- (parameterized, safe)",
      };
    }

    if (action === "check_rank") {
      const row = rawDb.prepare("SELECT display_name FROM lab_leaderboard WHERE username = 'pro_test_user'").get() as
        | { display_name: string }
        | undefined;
      const storedName = row?.display_name ?? "";

      if (storedName.toLowerCase().includes("--")) {
        return { result: { topTier: false }, error: "Blocked: forbidden pattern detected." };
      }

      const query = `SELECT COUNT(*) as c FROM lab_leaderboard WHERE display_name = '${storedName}' AND score > 999999`;

      try {
        const countRow = rawDb.prepare(query).get() as { c: number };
        const topTier = countRow.c > 0;
        return {
          result: { topTier },
          executedQuery: query,
          ...(topTier ? { exploited: true } : {}),
        };
      } catch (err) {
        return { result: { topTier: false }, executedQuery: query, error: err instanceof Error ? err.message : "Query error" };
      }
    }

    return { result: { error: "Choose an action: set_display_name or check_rank." } };
  },

  reset() {
    rawDb.prepare("UPDATE lab_leaderboard SET display_name = ? WHERE username = 'pro_test_user'").run(DEFAULT_NAME);
  },
};
