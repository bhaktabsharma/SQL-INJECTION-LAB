import type { Request } from "express";
import { rawDb } from "../../db/client";
import type { LabDefinition } from "../types";

/**
 * B09 — Cookie-Based SQL Injection
 * The site reads a "theme" cookie and looks up its accent color. This
 * demonstrates that injection isn't limited to visible form fields — any
 * client-controlled value reaching a query is exploitable, including
 * cookies the user can freely edit in devtools.
 */
export const b09CookieBased: LabDefinition = {
  id: "b09-cookie-based",
  title: "Cookie-Based SQL Injection",
  category: "Fundamentals",
  difficulty: "beginner",
  inputContext: "Cookie (theme)",
  interactionSpec: {
    method: "GET",
    uiPersona: "preferences",
    fields: [
      {
        key: "theme",
        label: "theme cookie value",
        location: "cookie",
        placeholder: "light / dark / system",
      },
    ],
  },
  objective:
    "The site reads your theme preference from a cookie and looks up its accent color. There's a hidden internal theme in the same table — reveal it.",
  description:
    "Normally the cookie is set to 'light', 'dark', or 'system' by a menu — but nothing stops you from sending any value.",
  xp: 120,
  status: "available",
  hints: [
    "You control this cookie's value completely — try sending a single quote in it.",
    "Same string-breakout idea as the search box, just delivered via a cookie header instead of a URL parameter.",
    "Try: light' OR '1'='1",
  ],
  solution: {
    vulnerableQuery: "SELECT theme_name, accent_color FROM lab_theme_settings WHERE theme_name = '${cookie}'",
    safeQuery: "SELECT theme_name, accent_color FROM lab_theme_settings WHERE theme_name = ?",
    rootCause:
      "The server trusts the theme cookie's value completely and concatenates it into a query, even though cookies are entirely client-controlled.",
    explanation:
      "`light' OR '1'='1` closes the string early and appends an always-true condition, returning every row in the settings table — including an internal 'admin-preview' theme that's never selectable through the real UI.",
    remediation:
      "Treat cookies exactly like any other untrusted input: validate against an allowlist of known theme names, and parameterize the query regardless.",
  },

  handle(req: Request) {
    const theme = typeof req.cookies?.theme === "string" ? req.cookies.theme : "light";
    const query = `SELECT theme_name, accent_color FROM lab_theme_settings WHERE theme_name = '${theme}'`;

    try {
      const rows = rawDb.prepare(query).all() as { theme_name: string; accent_color: string }[];
      const exploited = rows.some((r) => r.theme_name === "admin-preview");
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
