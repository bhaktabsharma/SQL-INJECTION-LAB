import type { Request } from "express";
import { rawDb } from "../../db/client";
import { realUserPasswords } from "../helpers";
import type { LabDefinition } from "../types";

const DEFAULT_BIO = "Just here to test things out!";

/**
 * A10 — Second-Order: User Profile
 * Genuinely two-stage: "Save profile" stores the bio via a fully
 * parameterized, safe UPDATE — no injection happens at storage time.
 * "View admin directory" later reads that SAME stored value back and
 * concatenates it — unsafely — into a completely different query. The
 * injection only fires on the second, unrelated action.
 */
export const a10SecondOrderProfile: LabDefinition = {
  id: "a10-second-order-profile",
  title: "Customer Profile Directory Sync",
  category: "Second-Order SQL Injection",
  difficulty: "advanced",
  inputContext: "Stored value (profile bio)",
  interactionSpec: {
    method: "POST",
    fields: [
      { key: "bio", label: "Profile bio", location: "body", placeholder: "Tell us about yourself..." },
      { key: "action", label: "action", location: "body" },
    ],
    actions: [
      { key: "save_profile", label: "1. Save profile" },
      { key: "view_admin_directory", label: "2. View admin directory" },
    ],
    actionFieldKey: "action",
  },
  objective:
    "Saving your bio is completely safe — it's properly parameterized. But an admin directory feature later reads stored bios back unsafely. Get real user credentials to leak through it.",
  description:
    "This is a genuine two-step exploit: first save a crafted bio (nothing happens yet), then trigger the admin directory view separately to fire the injection.",
  xp: 260,
  status: "available",
  hints: [
    "Saving the bio alone never triggers anything, no matter what you put in it — that part of the app is safe.",
    "The vulnerability is in a completely different feature that reads your bio back later and reuses it unsafely in its own query.",
    "Save a bio like: x' UNION SELECT username, password FROM lab_users -- then click 'View admin directory'.",
  ],
  solution: {
    vulnerableQuery: "SELECT username, role FROM lab_users WHERE bio LIKE '%${storedBio}%'",
    safeQuery: "SELECT username, role FROM lab_users WHERE bio LIKE '%' || ? || '%'",
    rootCause:
      "The bio is stored safely via a parameterized UPDATE, but a separate 'similar profiles' feature later reads it back and concatenates it directly into a new query — the injection point and the storage point are different requests entirely.",
    explanation:
      "Because the payload sits dormant in the database until the admin directory feature reuses it, no scanner or filter watching only the save request would ever catch this — the exploit only fires on a completely unrelated action, later.",
    remediation:
      "Treat EVERY use of stored data as a new, untrusted input — parameterize the query at the point of reuse, not just at the point of storage.",
  },

  handle(req: Request) {
    const action = typeof req.body?.action === "string" ? req.body.action : "";

    if (action === "save_profile") {
      const bio = typeof req.body?.bio === "string" ? req.body.bio : "";
      // SAFE: fully parameterized. No injection happens here, ever.
      rawDb.prepare("UPDATE lab_users SET bio = ? WHERE username = 'profile_test_user'").run(bio);
      return {
        result: { saved: true, bio },
        executedQuery: "UPDATE lab_users SET bio = ? WHERE username = 'profile_test_user' -- (parameterized, safe)",
      };
    }

    if (action === "view_admin_directory") {
      const row = rawDb.prepare("SELECT bio FROM lab_users WHERE username = 'profile_test_user'").get() as
        | { bio: string }
        | undefined;
      const storedBio = row?.bio ?? "";

      // VULNERABLE: the stored bio — attacker-controlled from step one —
      // is concatenated directly into a brand-new query here.
      const query = `SELECT username, role FROM lab_users WHERE bio LIKE '%${storedBio}%'`;

      try {
        const rows = rawDb.prepare(query).all() as { username: string; role: string }[];
        const realPasswords = new Set(realUserPasswords());
        const exploited = rows.some((r) => realPasswords.has(r.role));
        return {
          result: rows,
          executedQuery: query,
          ...(exploited ? { exploited: true } : {}),
        };
      } catch (err) {
        return { result: [], executedQuery: query, error: err instanceof Error ? err.message : "Query error" };
      }
    }

    return { result: { error: "Choose an action: save_profile or view_admin_directory." } };
  },

  reset() {
    rawDb.prepare("UPDATE lab_users SET bio = ? WHERE username = 'profile_test_user'").run(DEFAULT_BIO);
  },
};
