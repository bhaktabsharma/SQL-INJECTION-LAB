import type { Request } from "express";

export type Difficulty = "beginner" | "intermediate" | "advanced" | "expert" | "pro";

export type LabCategory =
  | "Fundamentals"
  | "Authentication SQL Injection"
  | "UNION SQL Injection"
  | "Error-Based SQL Injection"
  | "Blind SQL Injection"
  | "Second-Order SQL Injection"
  | "Filter Bypass"
  | "Advanced SQL Injection"
  | "HTTP/API SQL Injection"
  | "Real-World Scenarios";

export type LabStatus = "available" | "planned";

export interface LabSolution {
  vulnerableQuery: string;
  safeQuery: string;
  explanation: string;
  rootCause: string;
  remediation: string;
}

export type FieldLocation = "query" | "body" | "cookie" | "header";

export interface InteractionField {
  key: string;
  label: string;
  location: FieldLocation;
  placeholder?: string;
}

export interface InteractionSpec {
  method: "GET" | "POST";
  fields: InteractionField[];
  /** Optional named actions (rendered as separate buttons) for labs that
   * require a genuine multi-step flow, e.g. "Save profile" then, later,
   * "View admin directory" for second-order SQLi labs. Each action sets
   * the field named by `actionFieldKey` (default "action") before submit. */
  actions?: { key: string; label: string }[];
  actionFieldKey?: string;
  /**
   * Optional override picking a specialized UI shell by concept rather
   * than by category — several categories (Fundamentals especially) mix
   * genuinely different contexts (product search vs. a cookie-driven
   * theme picker vs. an availability check), so category alone isn't a
   * reliable signal for which "real app" a lab should look like.
   */
  uiPersona?: "storefront" | "dataConsole" | "preferences" | "headerInspector" | "contactForm";
}

export interface LabResponsePayload {
  /** Rendered result the vulnerable mini-app "shows" the learner. */
  result: unknown;
  /** Raw SQL actually executed — surfaced in the request/response panel for learning. */
  executedQuery?: string;
  error?: string;
  /**
   * Present ONLY when the handler's own data-driven check (real row counts,
   * real comparison against a stored secret, etc.) confirms the exploit
   * genuinely succeeded — never derived from matching the input string.
   *
   * IMPORTANT: this is a boolean signal only. The actual flag string is
   * NEVER included here or anywhere in an /interact response — it is only
   * ever obtainable via GET /api/labs/:id/reveal-flag, which itself checks
   * server-side that this exploited state was already recorded.
   */
  exploited?: boolean;
}

/** Lightweight metadata entry used to render the full lab matrix on the
 * dashboard, including labs not yet implemented in this build phase. */
export interface CatalogEntry {
  id: string;
  title: string;
  category: LabCategory;
  difficulty: Difficulty;
  inputContext: string;
  xp: number;
  status: LabStatus;
}

export interface LabDefinition {
  id: string;
  title: string;
  category: LabCategory;
  difficulty: Difficulty;
  inputContext: string;
  objective: string;
  description: string;
  xp: number;
  hints: string[];
  solution: LabSolution;
  status: LabStatus;
  interactionSpec: InteractionSpec;
  /** Executes the vulnerable app logic for this lab against the real request. */
  handle: (req: Request) => LabResponsePayload;
  /** Restores this lab's data/session state to its original seeded values. */
  reset: () => void;
}
