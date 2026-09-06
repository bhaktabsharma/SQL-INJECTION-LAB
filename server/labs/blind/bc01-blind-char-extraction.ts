import type { Request } from "express";
import { rawDb } from "../../db/client";
import type { LabDefinition } from "../types";

/**
 * Blind Character Extraction
 * The technique that every automated blind-SQLi tool is built on: test
 * one character at a time against a hidden value using nothing but a
 * true/false signal. This lab only requires proving the technique once
 * (correctly matching position 1), but the same request shape — swept
 * across positions and character candidates — is exactly how a real
 * script extracts an entire secret automatically.
 */
export const bc01BlindCharExtraction: LabDefinition = {
  id: "bc01-blind-char-extraction",
  title: "Password-Reset Verification Step",
  category: "Blind SQL Injection",
  difficulty: "expert",
  inputContext: "GET parameters (?position=&char=)",
  interactionSpec: {
    method: "GET",
    fields: [
      { key: "position", label: "Character position", location: "query", placeholder: "1" },
      { key: "char", label: "Character to test", location: "query", placeholder: "a" },
    ],
  },
  objective:
    "Determine the very first character of the admin account's real password using nothing but a true/false match — no data is ever shown.",
  description: "This is the exact technique real blind-SQLi automation tools use, just done manually here for one position.",
  xp: 320,
  status: "available",
  hints: [
    "Try position=1 with a few different letters and numbers for 'char' — watch for when the response flips to true.",
    "A real script would repeat this for every position, moving on once a match is found, until the whole secret is reconstructed.",
    "The comparison is case-sensitive and includes symbols — the real password isn't just letters.",
  ],
  solution: {
    vulnerableQuery: "SELECT COUNT(*) as c FROM lab_users WHERE username = 'admin' AND SUBSTR(password, ${position}, 1) = '${char}'",
    safeQuery: "SELECT COUNT(*) as c FROM lab_users WHERE username = 'admin' AND SUBSTR(password, ?, 1) = ?",
    rootCause: "Both the position and the candidate character are concatenated directly into the query with no validation or binding at all.",
    explanation:
      "SUBSTR(password, N, 1) extracts a single character at position N from the real stored password. Comparing it against a guessed character and reading only true/false lets you determine that one character genuinely — repeat for every position and every candidate character to reconstruct the entire secret without ever seeing it directly.",
    remediation: "Parameterize both values. This exact position+character oracle pattern is also a red flag on its own — a legitimate app has no reason to expose character-level comparison against a stored credential.",
  },

  handle(req: Request) {
    const positionRaw = typeof req.query.position === "string" ? req.query.position : "1";
    const charRaw = typeof req.query.char === "string" ? req.query.char : "";
    const query = `SELECT COUNT(*) as c FROM lab_users WHERE username = 'admin' AND SUBSTR(password, ${positionRaw}, 1) = '${charRaw}'`;

    try {
      const row = rawDb.prepare(query).get() as { c: number };
      const found = row.c > 0;
      // Genuine proof: matched position 1 against a single real character —
      // verified independently, not by trusting the query's own result alone.
      const realFirstChar = (
        rawDb.prepare("SELECT SUBSTR(password, 1, 1) as ch FROM lab_users WHERE username = 'admin'").get() as {
          ch: string;
        }
      ).ch;
      const exploited = found && positionRaw.trim() === "1" && charRaw === realFirstChar;
      return {
        result: { match: found },
        executedQuery: query,
        ...(exploited ? { exploited: true } : {}),
      };
    } catch (err) {
      return { result: { match: false }, executedQuery: query, error: err instanceof Error ? err.message : "Query error" };
    }
  },

  reset() {},
};
