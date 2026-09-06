import { Router } from "express";
import { labCatalog, getCatalogEntry, getLab } from "../labs/registry";
import { checkFlag, getFlagForLab } from "../engine/flagService";
import { getProgress, recordAttempt, recordCompletion, recordExploitConfirmed } from "../engine/progressService";
import { revealNextHint } from "../engine/hintService";
import { resetLab } from "../engine/resetService";
import { targetRouteById } from "../target-app/routeMap";
import { getDebugSnapshot, clearDebugSnapshot } from "../target-app/debugStore";

const router = Router();

// GET /api/labs — full catalog with progress, no flags/solutions.
router.get("/", (_req, res) => {
  const withProgress = labCatalog.map((entry) => ({
    ...entry,
    progress: getProgress(entry.id),
  }));
  res.json(withProgress);
});

// GET /api/labs/:id — single lab detail (objective, hints count, NOT the hint text or flag).
router.get("/:id", (req, res) => {
  const entry = getCatalogEntry(req.params.id);
  if (!entry) return res.status(404).json({ error: "Lab not found." });

  const lab = getLab(req.params.id);
  res.json({
    ...entry,
    progress: getProgress(entry.id),
    objective: lab?.objective ?? null,
    description: lab?.description ?? null,
    interactionSpec: lab?.interactionSpec ?? null,
    totalHints: lab?.hints.length ?? 0,
    solutionAvailable: !!(lab && getProgress(entry.id).completed),
    // Where the REAL target application for this lab lives — the
    // primary workflow. The legacy /interact quick-tester is secondary.
    targetRoute: targetRouteById[req.params.id] ?? null,
  });
});

// GET /api/labs/:id/debug — opt-in Developer / Lab Debug View. Returns
// the most recent raw request/response (including the actual executed
// SQL) captured from a real hit against this lab's target-application
// route. Never included in normal target-app responses; the learner
// must explicitly ask for this via the "Developer / Lab Debug View"
// toggle in the UI.
router.get("/:id/debug", (req, res) => {
  const lab = getLab(req.params.id);
  if (!lab) return res.status(404).json({ error: "Lab not found." });

  const snapshot = getDebugSnapshot(req.params.id);
  if (!snapshot) {
    return res.status(404).json({ error: "No requests captured yet — interact with the target application first." });
  }
  res.json(snapshot);
});

// GET /api/labs/:id/solution — only unlocked after completion.
router.get("/:id/solution", (req, res) => {
  const lab = getLab(req.params.id);
  if (!lab) return res.status(404).json({ error: "Lab not found." });

  const progress = getProgress(lab.id);
  if (!progress.completed) {
    return res.status(403).json({ error: "Complete the lab to unlock its solution." });
  }
  res.json(lab.solution);
});

// ANY /api/labs/:id/interact — the actual vulnerable mini-app endpoint.
// CRITICAL: this NEVER returns the actual flag string, even on successful
// exploitation. It only ever returns a boolean `exploited` signal. The
// server independently persists that confirmation; the flag itself is
// only obtainable afterward via GET /reveal-flag.
router.all("/:id/interact", (req, res) => {
  const lab = getLab(req.params.id);
  if (!lab) return res.status(404).json({ error: "Lab not found or not yet available in this build." });

  const payload = lab.handle(req);

  if (payload.exploited) {
    recordExploitConfirmed(lab.id);
  }

  // Defense in depth: even though lab handlers are written to only ever
  // set `exploited: true/undefined` (never a flag value), strip anything
  // else on this key before it leaves the server, in case a future lab
  // is authored incorrectly.
  const safePayload = { ...payload, exploited: payload.exploited === true ? true : undefined };
  res.json(safePayload);
});

// GET /api/labs/:id/reveal-flag — the ONLY place the actual flag is ever
// returned, and only once the server has independently recorded that this
// lab's exploit condition was genuinely met.
router.get("/:id/reveal-flag", (req, res) => {
  const lab = getLab(req.params.id);
  if (!lab) return res.status(404).json({ error: "Lab not found." });

  const progress = getProgress(lab.id);
  if (!progress.exploitConfirmed) {
    return res.status(403).json({ error: "Exploit the lab first — the flag isn't available yet." });
  }

  res.json({ flag: getFlagForLab(lab.id) });
});

// POST /api/labs/:id/hint — reveal the next hint.
router.post("/:id/hint", (req, res) => {
  const result = revealNextHint(req.params.id);
  if ("error" in result) return res.status(400).json(result);
  res.json(result);
});

// POST /api/labs/:id/flag — { flag: string }
router.post("/:id/flag", (req, res) => {
  const lab = getLab(req.params.id);
  if (!lab) return res.status(404).json({ error: "Lab not found." });

  const submitted = typeof req.body?.flag === "string" ? req.body.flag : "";
  recordAttempt(lab.id);

  const correct = checkFlag(lab.id, submitted);
  if (!correct) {
    return res.json({ correct: false });
  }

  const progress = recordCompletion(lab.id, lab.xp);
  res.json({ correct: true, progress });
});

// POST /api/labs/:id/reset
router.post("/:id/reset", (req, res) => {
  const result = resetLab(req.params.id);
  if ("error" in result) return res.status(400).json(result);
  res.json(result);
});

export default router;
