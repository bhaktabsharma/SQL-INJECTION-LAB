import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import path from "node:path";
import * as schema from "./schema";

const DB_PATH = path.join(process.cwd(), "server", "db", "lab.sqlite");

// Single connection, shared by the safe Drizzle layer and the intentionally
// vulnerable raw-SQL lab handlers. WAL mode keeps it responsive under the
// concurrent reads/writes a browser client generates.
export const rawDb = new Database(DB_PATH);
rawDb.pragma("journal_mode = WAL");
rawDb.pragma("foreign_keys = ON");

export const db = drizzle(rawDb, { schema });

export function getDbPath() {
  return DB_PATH;
}
