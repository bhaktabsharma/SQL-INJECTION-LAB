import type { Request } from "express";
import { rawDb } from "../../db/client";
import { realProductNames } from "../helpers";
import type { LabDefinition } from "../types";

/**
 * I07 — Finding a Displayable Column
 * The underlying query still selects 4 columns, but the page only ever
 * renders ONE of them (a single "display" string) — mirroring real
 * apps where extracted data is useless unless it lands in a column the
 * page actually shows. The learner must find which UNION slot surfaces.
 */
export const i07DisplayableColumn: LabDefinition = {
  id: "i07-displayable-column",
  title: "Product Preview Widget",
  category: "UNION SQL Injection",
  difficulty: "intermediate",
  inputContext: "GET parameter (?id=)",
  interactionSpec: {
    method: "GET",
    uiPersona: "storefront",
    fields: [{ key: "id", label: "Product ID", location: "query", placeholder: "e.g. 0" }],
  },
  objective:
    "This product page only displays ONE piece of text per result, even though the query behind it selects 4 columns. Figure out which UNION column position actually shows up.",
  description: "The page renders a single line of text per row — not a full data dump like the earlier UNION lab.",
  xp: 150,
  status: "available",
  hints: [
    "You already know this query has 4 columns from the previous lab.",
    "Try putting a different, recognizable string in each of the 4 UNION slots and see which one shows up on the page.",
    "Example: 0 UNION SELECT 'one','two','three','four' -- — then check which word appears.",
  ],
  solution: {
    vulnerableQuery: "SELECT id, name, description, price FROM lab_products WHERE id = ${input}",
    safeQuery: "SELECT id, name, description, price FROM lab_products WHERE id = ?",
    rootCause:
      "The application only renders the `name` column (2nd position) to the page, but the full row is still fetched from the vulnerable query underneath.",
    explanation:
      "Only whatever lands in the 2nd UNION column position is visible in the rendered output — the `name` field. Any data you want to exfiltrate through this particular page must be placed there.",
    remediation: "The rendering surface doesn't limit what an attacker can query — the fix is still to parameterize the underlying SQL.",
  },

  handle(req: Request) {
    const idRaw = typeof req.query.id === "string" ? req.query.id : "1";
    const query = `SELECT id, name, description, price FROM lab_products WHERE id = ${idRaw}`;

    try {
      const rows = rawDb.prepare(query).all() as { name: string }[];
      // Only the "name" column is ever surfaced to the page — mirrors a
      // real UI that renders one field per row.
      const display = rows.map((r) => ({ display: r.name }));
      // Data-driven: true if any displayed value isn't a real product
      // name — proof of a genuine injected value in the right column,
      // regardless of which base ID (matching zero or several rows) the
      // payload used.
      const realNames = new Set(realProductNames());
      const exploited = display.some((d) => typeof d.display === "string" && !realNames.has(d.display));
      return {
        result: display,
        executedQuery: query,
        ...(exploited ? { exploited: true } : {}),
      };
    } catch (err) {
      return { result: [], executedQuery: query, error: err instanceof Error ? err.message : "Query error" };
    }
  },

  reset() {},
};
