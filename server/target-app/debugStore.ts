import type { Request } from "express";
import type { LabResponsePayload } from "../labs/types";

/**
 * DEVELOPER / LAB DEBUG VIEW STORE
 * ---------------------------------
 * Holds the most recent raw request/response (including the actual
 * executed SQL) for each lab, purely in memory. This is intentionally
 * NOT included in the target application's normal HTTP response — it
 * is only ever readable via the separate, explicitly opt-in
 * `GET /api/labs/:id/debug` endpoint the frontend's "Developer / Lab
 * Debug View" panel calls when the learner clicks to reveal it.
 *
 * Local, single-user, offline training tool: a simple module-level map
 * (no session-scoping, no persistence) is intentional and sufficient.
 */
export interface DebugSnapshot {
  labId: string;
  timestamp: string;
  request: {
    method: string;
    path: string;
    query: Record<string, unknown>;
    body: unknown;
    cookies: Record<string, unknown>;
    headers: Record<string, unknown>;
  };
  response: {
    status: number;
    executedQuery?: string;
    result: unknown;
    error?: string;
  };
  exploited: boolean;
}

const store = new Map<string, DebugSnapshot>();

/** Headers that are noisy/irrelevant for a training debug view. */
const HIDDEN_HEADERS = new Set(["cookie", "connection", "accept-encoding", "accept-language"]);

function pickHeaders(req: Request): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(req.headers)) {
    if (HIDDEN_HEADERS.has(k.toLowerCase())) continue;
    out[k] = v;
  }
  return out;
}

export function recordDebugSnapshot(
  labId: string,
  req: Request,
  status: number,
  payload: LabResponsePayload
) {
  store.set(labId, {
    labId,
    timestamp: new Date().toISOString(),
    request: {
      method: req.method,
      path: req.originalUrl,
      query: req.query as Record<string, unknown>,
      body: req.body,
      cookies: (req.cookies as Record<string, unknown>) ?? {},
      headers: pickHeaders(req),
    },
    response: {
      status,
      executedQuery: payload.executedQuery,
      result: payload.result,
      error: payload.error,
    },
    exploited: payload.exploited === true,
  });
}

export function getDebugSnapshot(labId: string): DebugSnapshot | undefined {
  return store.get(labId);
}

export function clearDebugSnapshot(labId: string) {
  store.delete(labId);
}
