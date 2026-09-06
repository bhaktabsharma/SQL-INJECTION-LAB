import type { Request } from "express";
import { rawDb } from "../../db/client";
import { realUserPasswords } from "../helpers";
import type { LabDefinition } from "../types";

/**
 * Cookie-Based SQLi: Language Selection
 * A different cookie-driven feature than the theme lab, and a genuinely
 * different technique: full UNION extraction rather than a simple
 * OR-bypass reveal — cookies are just as capable an injection vector as
 * any form field for any technique, not only the simplest one.
 */
export const lg01LanguageCookie: LabDefinition = {
  id: "lg01-language-cookie",
  title: "Cookie-Based SQLi: Language Selection",
  category: "Fundamentals",
  difficulty: "intermediate",
  inputContext: "Cookie (lang)",
  interactionSpec: {
    method: "GET",
    uiPersona: "preferences",
    fields: [{ key: "lang", label: "lang cookie value", location: "cookie", placeholder: "en / es / fr" }],
  },
  objective: "The site reads your language cookie and shows a translated welcome message. Extract a real password into that message via UNION.",
  description: "Normally set to 'en', 'es', or 'fr' by a language picker — but it's just a cookie you fully control.",
  xp: 170,
  status: "available",
  hints: [
    "This is a single-column query — the welcome text is the only thing selected.",
    "You've already used UNION through cookies conceptually — the string-breakout part is identical to a form field.",
    "Try: en' UNION SELECT password FROM lab_users WHERE username='admin' -- ",
  ],
  solution: {
    vulnerableQuery: "SELECT welcome_text FROM lab_translations WHERE lang_code = '${cookie}'",
    safeQuery: "SELECT welcome_text FROM lab_translations WHERE lang_code = ?",
    rootCause: "The language cookie is concatenated directly into a single-column query with no parameterization.",
    explanation:
      "`en' UNION SELECT password FROM lab_users WHERE username='admin' -- ` matches the required 1-column shape, replacing the welcome message with the real admin password.",
    remediation: "Treat cookies like any other untrusted input — validate against an allowlist of known language codes, and parameterize regardless.",
  },

  handle(req: Request) {
    const lang = typeof req.cookies?.lang === "string" ? req.cookies.lang : "en";
    const query = `SELECT welcome_text FROM lab_translations WHERE lang_code = '${lang}'`;

    try {
      const rows = rawDb.prepare(query).all() as { welcome_text: string }[];
      const realPasswords = new Set(realUserPasswords());
      const exploited = rows.some((r) => realPasswords.has(r.welcome_text));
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
