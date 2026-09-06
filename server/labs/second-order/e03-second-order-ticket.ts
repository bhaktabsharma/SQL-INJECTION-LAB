import type { Request } from "express";
import { rawDb } from "../../db/client";
import { realUserPasswords } from "../helpers";
import type { LabDefinition } from "../types";

const DEFAULT_SUBJECT = "Question about my recent order";

/**
 * E03 — Second-Order: Support Ticket
 * Like A10, but with an added twist: the "related tickets" feature that
 * later reuses the stored subject also applies a `--`-blacklist filter at
 * THAT point (not at storage) — so even though storage is completely
 * unfiltered, the reuse point still needs a block-comment bypass.
 */
export const e03SecondOrderTicket: LabDefinition = {
  id: "e03-second-order-ticket",
  title: "Support Ticket Triage",
  category: "Second-Order SQL Injection",
  difficulty: "expert",
  inputContext: "Stored value (ticket subject)",
  interactionSpec: {
    method: "POST",
    fields: [
      { key: "subject", label: "Ticket subject", location: "body", placeholder: "What's this about?" },
      { key: "action", label: "action", location: "body" },
    ],
    actions: [
      { key: "submit_ticket", label: "1. Submit ticket" },
      { key: "view_related", label: "2. View related tickets" },
    ],
    actionFieldKey: "action",
  },
  objective:
    "Submitting a ticket is completely unfiltered and safe. The 'related tickets' feature that reads it back later has its own '--' filter, though — you'll need both the second-order trick and a filter bypass together.",
  description: "A genuine two-step exploit, like the earlier profile lab, but with an extra filter layer on the reuse side.",
  xp: 340,
  status: "available",
  hints: [
    "Submitting the ticket alone never triggers anything, no matter what's in the subject.",
    "When you view related tickets, your stored subject gets reused in a new query — and that query's own filter blocks '--' specifically.",
    "You already know an alternative comment style that isn't blacklisted here.",
  ],
  solution: {
    vulnerableQuery: "SELECT id, subject FROM lab_support_tickets WHERE subject LIKE '%${storedSubject}%' AND resolved = 0",
    safeQuery: "SELECT id, subject FROM lab_support_tickets WHERE subject LIKE '%' || ? || '%' AND resolved = 0",
    rootCause:
      "The subject is stored safely via a parameterized query, but reused unsafely later — and the filter protecting that reuse point only blocks one comment style.",
    explanation:
      "Saving `x' UNION SELECT username, password FROM lab_users /* ` as the subject passes the (unfiltered) storage step untouched. When related tickets are viewed, the filter checks for `--` and finds none, so the block comment slips through and silently consumes the trailing `AND resolved = 0`, exposing real credentials.",
    remediation:
      "Parameterize the query at the point of reuse — don't rely on filtering stored data that was never validated at the point it was actually used unsafely.",
  },

  handle(req: Request) {
    const action = typeof req.body?.action === "string" ? req.body.action : "";

    if (action === "submit_ticket") {
      const subject = typeof req.body?.subject === "string" ? req.body.subject : "";
      // SAFE: fully parameterized. No filtering, but no injection risk either.
      rawDb.prepare("UPDATE lab_support_tickets SET subject = ? WHERE id = 1").run(subject);
      return {
        result: { saved: true, subject },
        executedQuery: "UPDATE lab_support_tickets SET subject = ? WHERE id = 1 -- (parameterized, safe)",
      };
    }

    if (action === "view_related") {
      const row = rawDb.prepare("SELECT subject FROM lab_support_tickets WHERE id = 1").get() as
        | { subject: string }
        | undefined;
      const storedSubject = row?.subject ?? "";

      if (storedSubject.toLowerCase().includes("--")) {
        return { result: [], error: "Blocked: forbidden pattern detected in ticket subject." };
      }

      const query = `SELECT id, subject FROM lab_support_tickets WHERE subject LIKE '%${storedSubject}%' AND resolved = 0`;

      try {
        const rows = rawDb.prepare(query).all() as { id: number; subject: string }[];
        const realPasswords = new Set(realUserPasswords());
        const exploited = rows.some((r) => realPasswords.has(r.subject));
        return {
          result: rows,
          executedQuery: query,
          ...(exploited ? { exploited: true } : {}),
        };
      } catch (err) {
        return { result: [], executedQuery: query, error: err instanceof Error ? err.message : "Query error" };
      }
    }

    return { result: { error: "Choose an action: submit_ticket or view_related." } };
  },

  reset() {
    rawDb.prepare("UPDATE lab_support_tickets SET subject = ?, resolved = 0 WHERE id = 1").run(DEFAULT_SUBJECT);
  },
};
