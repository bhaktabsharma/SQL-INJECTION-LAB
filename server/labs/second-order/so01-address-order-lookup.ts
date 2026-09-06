import type { Request } from "express";
import { rawDb } from "../../db/client";
import { realUserPasswords } from "../helpers";
import type { LabDefinition } from "../types";

const DEFAULT_ADDRESS = "123 Main St, Springfield";

/**
 * Second-Order: Address Update → Order Lookup
 * Updating your shipping address is completely safe — parameterized.
 * A separate "orders shipping nearby" feature later reads that address
 * back and reuses it unsafely in a brand-new query.
 */
export const so01AddressOrderLookup: LabDefinition = {
  id: "so01-address-order-lookup",
  title: "Shipping Address & Nearby Orders",
  category: "Second-Order SQL Injection",
  difficulty: "advanced",
  inputContext: "Stored value (shipping address)",
  interactionSpec: {
    method: "POST",
    fields: [
      { key: "address", label: "Shipping address", location: "body", placeholder: "123 Main St" },
      { key: "action", label: "action", location: "body" },
    ],
    actions: [
      { key: "update_address", label: "1. Update address" },
      { key: "find_nearby_orders", label: "2. Find orders shipping nearby" },
    ],
    actionFieldKey: "action",
  },
  objective:
    "Updating your address is completely safe. A 'nearby orders' feature reuses it later, unsafely — extract real user credentials through that reuse.",
  description: "A genuine two-step exploit: address storage is inert, the reuse point is where the injection actually fires.",
  xp: 260,
  status: "available",
  hints: [
    "Saving your address, by itself, never triggers anything regardless of what you put in it.",
    "The 'nearby orders' feature reads your stored address back and reuses it directly in a new query.",
    "Try saving: x' UNION SELECT username, password FROM lab_users -- ",
  ],
  solution: {
    vulnerableQuery: "SELECT item_summary, tracking_code FROM lab_orders WHERE tracking_code LIKE '%${storedAddress}%'",
    safeQuery: "SELECT item_summary, tracking_code FROM lab_orders WHERE tracking_code LIKE '%' || ? || '%'",
    rootCause: "The address is stored safely via a parameterized UPDATE, but reused unsafely in a completely different query by the 'nearby orders' feature.",
    explanation:
      "Saving `x' UNION SELECT username, password FROM lab_users -- ` as your address is inert at save time. When 'nearby orders' runs later, it concatenates that stored value directly, and the UNION extracts real credentials.",
    remediation: "Parameterize the query at the point of reuse — the fact that storage was safe doesn't protect a later, separate use of the same data.",
  },

  handle(req: Request) {
    const action = typeof req.body?.action === "string" ? req.body.action : "";

    if (action === "update_address") {
      const address = typeof req.body?.address === "string" ? req.body.address : "";
      rawDb.prepare("UPDATE lab_users SET shipping_address = ? WHERE username = 'profile_test_user'").run(address);
      return {
        result: { saved: true, address },
        executedQuery: "UPDATE lab_users SET shipping_address = ? WHERE username = 'profile_test_user' -- (parameterized, safe)",
      };
    }

    if (action === "find_nearby_orders") {
      const row = rawDb
        .prepare("SELECT shipping_address FROM lab_users WHERE username = 'profile_test_user'")
        .get() as { shipping_address: string } | undefined;
      const storedAddress = row?.shipping_address ?? "";

      const query = `SELECT item_summary, tracking_code FROM lab_orders WHERE tracking_code LIKE '%${storedAddress}%'`;

      try {
        const rows = rawDb.prepare(query).all() as { item_summary: string; tracking_code: string }[];
        const realPasswords = new Set(realUserPasswords());
        const exploited = rows.some((r) => realPasswords.has(r.item_summary) || realPasswords.has(r.tracking_code));
        return {
          result: rows,
          executedQuery: query,
          ...(exploited ? { exploited: true } : {}),
        };
      } catch (err) {
        return { result: [], executedQuery: query, error: err instanceof Error ? err.message : "Query error" };
      }
    }

    return { result: { error: "Choose an action: update_address or find_nearby_orders." } };
  },

  reset() {
    rawDb.prepare("UPDATE lab_users SET shipping_address = ? WHERE username = 'profile_test_user'").run(DEFAULT_ADDRESS);
  },
};
