import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

/**
 * SAFE APPLICATION TABLES
 * -----------------------
 * These tables back the lab platform itself (progress tracking, flag
 * derivation, hint counters). They are only ever touched through Drizzle
 * with parameterized queries — they are NOT part of the intentionally
 * vulnerable surface.
 *
 * The vulnerable "in-lab" data (users, products, orders, tickets, etc.)
 * lives in separate tables created via raw SQL in seed.ts, and is queried
 * with deliberate raw string concatenation inside server/labs/**.
 */

export const installMeta = sqliteTable("install_meta", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  salt: text("salt").notNull(),
  createdAt: text("created_at").notNull(),
});

export const labProgress = sqliteTable("lab_progress", {
  labId: text("lab_id").primaryKey(),
  completed: integer("completed", { mode: "boolean" }).notNull().default(false),
  attempts: integer("attempts").notNull().default(0),
  hintsUsed: integer("hints_used").notNull().default(0),
  xpEarned: integer("xp_earned").notNull().default(0),
  completedAt: text("completed_at"),
  /** Server-verified proof that the exploit itself succeeded, recorded
   * BEFORE the flag is ever revealed to the client. This is what actually
   * gates access to GET /reveal-flag — not the flag submission step. */
  exploitConfirmed: integer("exploit_confirmed", { mode: "boolean" }).notNull().default(false),
});
