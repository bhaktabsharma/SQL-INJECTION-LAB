import type { Request } from "express";
import { rawDb } from "../../db/client";
import { realUserPasswords } from "../helpers";
import type { LabDefinition } from "../types";

function isBlocked(raw: string): boolean {
  return raw.includes("'") || raw.includes("--");
}

/**
 * Double URL-Encoding Bypass
 * The API accepts a "legacy encoded format" for backwards compatibility
 * and explicitly decodes it TWICE in application code — both decode
 * passes are deliberate and app-controlled (unlike relying on a
 * transport-level auto-decode, which browser-side URL-encoding would
 * silently cancel out before it ever reached the server). The filter
 * only ever inspects the value before either decode happens.
 */
export const de01DoubleEncoding: LabDefinition = {
  id: "de01-double-encoding",
  title: "Legacy Search API",
  category: "Filter Bypass",
  difficulty: "pro",
  inputContext: "POST body (q) — legacy double-encoded format",
  interactionSpec: {
    method: "POST",
    uiPersona: "storefront",
    fields: [{ key: "q", label: "Search term (legacy encoded format)", location: "body", placeholder: "e.g. keyboard" }],
  },
  objective:
    "This search API accepts a 'legacy encoded' search format and decodes it twice. Unlike the earlier normalization-bypass lab, encoding your payload only once won't get through the filter here — figure out why.",
  description: "The API documentation mentions this field is percent-encoded TWICE for backwards compatibility with an old client. That detail matters.",
  xp: 480,
  status: "available",
  hints: [
    "Single percent-encoding (like %27) won't get past the filter — it still contains a literal quote-adjacent pattern the filter is watching for after checking the raw text.",
    "The API decodes this field twice, deliberately, in that order. The filter only ever sees the raw, undecoded value you actually send.",
    "Encode your payload twice: a quote becomes %2527 (not %27), and each dash becomes %252D (not %2D). Try: x%2527 UNION SELECT id, username, password, 1 FROM lab_users %252D%252D",
  ],
  solution: {
    vulnerableQuery: "SELECT id, name, description, price FROM lab_products WHERE name LIKE '%${decoded}%'",
    safeQuery: "SELECT id, name, description, price FROM lab_products WHERE name LIKE '%' || ? || '%'",
    rootCause: "The filter checks the raw, undecoded input, but the app then explicitly decodes it twice before using it — two full decode passes the filter never accounts for.",
    explanation:
      "`%2527` and `%252D%252D` contain no literal quote or dash characters at all, so the filter passes them untouched. Two explicit `decodeURIComponent()` calls in the app's own code then fully resolve them into a real `'` and `--`, completing the injection well after the filter already finished.",
    remediation: "Validate input after every decoding step your own code performs, not just the ones a framework does automatically — and be skeptical of any 'legacy double-encoded format' requirement in the first place.",
  },

  handle(req: Request) {
    const raw = typeof req.body?.q === "string" ? req.body.q : "";

    if (isBlocked(raw)) {
      return { result: [], executedQuery: undefined, error: "Request blocked: forbidden character detected." };
    }

    let decoded = raw;
    try {
      decoded = decodeURIComponent(decoded);
      decoded = decodeURIComponent(decoded);
    } catch {
      // leave as-is if malformed
    }

    const query = `SELECT id, name, description, price FROM lab_products WHERE name LIKE '%${decoded}%'`;

    try {
      const rows = rawDb.prepare(query).all() as { description: string }[];
      const realPasswords = new Set(realUserPasswords());
      const exploited = rows.some((r) => realPasswords.has(r.description));
      return {
        result: rows,
        executedQuery: query,
        ...(exploited ? { exploited: true } : {}),
      };
    } catch (err) {
      return { result: [], executedQuery: query, error: err instanceof Error ? err.message : "Query error" };
    }
  },

  reset() {},
};

