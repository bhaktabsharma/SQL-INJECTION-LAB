import type { Request } from "express";
import { rawDb } from "../../db/client";
import { realUserPasswords } from "../helpers";
import type { LabDefinition } from "../types";

/**
 * HTTP Header SQLi: Browser Override Header
 * A different header than the region-pricing lab, and a genuinely
 * different technique: full UNION extraction. Uses a custom
 * X-Browser-Override header rather than the real User-Agent — browsers'
 * fetch() API actually forbids scripts from overriding User-Agent
 * itself, which would make a lab built around it unsolvable through this
 * app's own UI even though it'd work fine via curl.
 */
export const ua01UserAgentHeader: LabDefinition = {
  id: "ua01-user-agent-header",
  title: "HTTP Header SQLi: Browser Override",
  category: "Fundamentals",
  difficulty: "intermediate",
  inputContext: "HTTP header (X-Browser-Override)",
  interactionSpec: {
    method: "GET",
    uiPersona: "headerInspector",
    fields: [
      { key: "X-Browser-Override", label: "X-Browser-Override header", location: "header", placeholder: "Chrome / Firefox / Safari" },
    ],
  },
  objective: "A browser compatibility checker reads this debug override header when present. Extract a real password through it via UNION.",
  description: "A support-requested debug feature for QA to force a specific browser-detection result — rarely reviewed as carefully as user-facing fields.",
  xp: 170,
  status: "available",
  hints: [
    "This is a single-column lookup — only the browser name is selected.",
    "This custom header reaches the query exactly the same way any other input would.",
    "Try: Chrome' UNION SELECT password FROM lab_users WHERE username='admin' -- ",
  ],
  solution: {
    vulnerableQuery: "SELECT browser_name FROM lab_browser_support WHERE user_agent_pattern = '${header}'",
    safeQuery: "SELECT browser_name FROM lab_browser_support WHERE user_agent_pattern = ?",
    rootCause: "The override header is concatenated directly into a single-column query, despite being a completely ordinary, client-controlled value.",
    explanation:
      "`Chrome' UNION SELECT password FROM lab_users WHERE username='admin' -- ` matches the 1-column shape, replacing the reported browser name with the real admin password.",
    remediation: "Never assume a 'debug-only' or internal-sounding header is safe by virtue of being unofficial — validate and parameterize every header value used in a query.",
  },

  handle(req: Request) {
    const ua = typeof req.headers["x-browser-override"] === "string" ? req.headers["x-browser-override"] : "Chrome";
    const query = `SELECT browser_name FROM lab_browser_support WHERE user_agent_pattern = '${ua}'`;

    try {
      const rows = rawDb.prepare(query).all() as { browser_name: string }[];
      const realPasswords = new Set(realUserPasswords());
      const exploited = rows.some((r) => realPasswords.has(r.browser_name));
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
