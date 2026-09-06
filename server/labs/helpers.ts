import { rawDb } from "../db/client";

/** Count of legitimately visible products — used by several labs to detect
 * when an injected query has returned more rows than any single legitimate
 * filter could ever produce. */
export function totalVisibleProducts(): number {
  const row = rawDb.prepare("SELECT COUNT(*) as c FROM lab_products WHERE is_hidden = 0").get() as {
    c: number;
  };
  return row.c;
}

/**
 * Doubles single quotes (the naive, incomplete "escaping" real apps
 * sometimes apply to only one field). Used by I03/I04 to demonstrate that
 * one field being properly protected doesn't matter if another isn't.
 */
export function naiveEscape(input: string): string {
  return input.replace(/'/g, "''");
}

/** Real, currently visible product names — used to verify a UNION result
 * genuinely contains an attacker-controlled value, regardless of which
 * base ID (matching zero or several real rows) the payload used. */
export function realProductNames(): string[] {
  const rows = rawDb.prepare("SELECT name FROM lab_products WHERE is_hidden = 0").all() as { name: string }[];
  return rows.map((r) => r.name);
}

/** Real stored password values currently in the DB — used to verify a UNION
 * extraction genuinely pulled real secret data, not a coincidence. */
export function realUserPasswords(): string[] {
  const rows = rawDb.prepare("SELECT password FROM lab_users").all() as { password: string }[];
  return rows.map((r) => r.password);
}

/** Real user-defined table names currently in the schema (excludes SQLite's
 * own internal sqlite_ tables) — used to verify a UNION-based enumeration
 * genuinely reflects the live schema, not a hardcoded guess. */
export function realTableNames(): string[] {
  const rows = rawDb
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
    .all() as { name: string }[];
  return rows.map((r) => r.name);
}

/** Real column names for a given table — used to verify a UNION-based
 * column enumeration genuinely reflects the live schema. */
export function realColumnNames(table: string): string[] {
  const rows = rawDb.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  return rows.map((r) => r.name);
}
