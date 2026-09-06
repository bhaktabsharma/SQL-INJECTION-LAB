import { Router } from "express";
import { labCatalog } from "../labs/registry";
import { getAllProgress } from "../engine/progressService";

const router = Router();

router.get("/summary", (_req, res) => {
  const all = getAllProgress();
  const completedIds = new Set(all.filter((p) => p.completed).map((p) => p.labId));

  const byDifficulty: Record<string, { total: number; completed: number }> = {
    beginner: { total: 0, completed: 0 },
    intermediate: { total: 0, completed: 0 },
    advanced: { total: 0, completed: 0 },
    expert: { total: 0, completed: 0 },
    pro: { total: 0, completed: 0 },
  };

  labCatalog.forEach((entry) => {
    byDifficulty[entry.difficulty].total += 1;
    if (completedIds.has(entry.id)) byDifficulty[entry.difficulty].completed += 1;
  });

  res.json({
    totalLabs: labCatalog.length,
    completed: completedIds.size,
    remaining: labCatalog.length - completedIds.size,
    byDifficulty,
    totalXp: all.reduce((sum, p) => sum + p.xpEarned, 0),
  });
});

export default router;
