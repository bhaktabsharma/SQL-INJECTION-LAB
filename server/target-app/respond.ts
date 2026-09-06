import type { Request } from "express";
import { getLab } from "../labs/registry";
import { recordExploitConfirmed } from "../engine/progressService";
import { recordDebugSnapshot } from "./debugStore";
import type { LabResponsePayload } from "../labs/types";

export interface ExecutedLab {
  status: number;
  payload: LabResponsePayload;
  /** Realistic, non-spoiling message safe to show the learner directly.
   * Never mentions "filter", "blocked", "SQL", or "injection". */
  publicError?: string;
  notFound?: boolean;
}

/**
 * Generic, application-sounding rejection messages a real app might
 * show for a request a validation layer rejected — deliberately
 * generic so the existence/behavior of the underlying filter isn't
 * handed to the learner (see spec: don't reveal "Security filter:
 * BLOCKED"-style internals). The lab's OWN handler message is still
 * preserved, verbatim, in the opt-in Developer/Debug view.
 */
function genericizeBlockedMessage(): string {
  const options = [
    "We couldn't process that request. Please check your input and try again.",
    "That value isn't valid for this field.",
    "Your request could not be completed as submitted.",
  ];
  // Deterministic (not random) so the same lab always shows the same
  // copy — avoids the response itself becoming a side-channel signal.
  return options[0];
}

/**
 * Runs the given lab's existing (unchanged) vulnerable handler against
 * a real request hitting a realistic target-application route, then:
 *  - independently records server-side whether the exploit condition
 *    was genuinely met (never trusts the client to report this back),
 *  - stores a full raw snapshot for the opt-in Developer/Debug view,
 *  - returns a realistic HTTP status code and a learner-safe error
 *    message, with `executedQuery` / `exploited` never included.
 */
export function executeLab(labId: string, req: Request): ExecutedLab {
  const lab = getLab(labId);
  if (!lab) {
    return {
      status: 404,
      payload: { result: null, error: "Not found." },
      publicError: "Not found.",
      notFound: true,
    };
  }

  const payload = lab.handle(req);

  let status = 200;
  let publicError: string | undefined;

  if (payload.error) {
    const isValidationRejection = /^(Request blocked:|Blocked:)/i.test(payload.error);
    if (isValidationRejection) {
      status = 400;
      publicError = genericizeBlockedMessage();
    } else {
      // Genuine database error — intentionally realistic for
      // error-based SQLi labs. Shown as-is; this IS the lab.
      status = 500;
      publicError = payload.error;
    }
  }

  if (payload.exploited === true) {
    recordExploitConfirmed(labId);
  }

  recordDebugSnapshot(labId, req, status, payload);

  return { status, payload, publicError };
}

/** Strips internal-only fields before anything is sent to the real
 * HTTP client. Use for JSON API routes; HTML routes should build their
 * own markup from `payload.result` and never touch this at all. */
export function publicJson(executed: ExecutedLab): unknown {
  if (executed.publicError) {
    return { error: executed.publicError };
  }
  return executed.payload.result;
}
