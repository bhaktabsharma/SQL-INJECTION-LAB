import type { Difficulty } from "../lib/api";

const LABELS: Record<Difficulty, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
  expert: "Expert",
  pro: "Pro",
};

const COLORS: Record<Difficulty, string> = {
  beginner: "text-difficulty-beginner border-difficulty-beginner/40 bg-difficulty-beginner/10",
  intermediate: "text-difficulty-intermediate border-difficulty-intermediate/40 bg-difficulty-intermediate/10",
  advanced: "text-difficulty-advanced border-difficulty-advanced/40 bg-difficulty-advanced/10",
  expert: "text-difficulty-expert border-difficulty-expert/40 bg-difficulty-expert/10",
  pro: "text-difficulty-pro border-difficulty-pro/40 bg-difficulty-pro/10",
};

export function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  return (
    <span className={`text-xs font-medium px-2 py-0.5 rounded border ${COLORS[difficulty]}`}>
      {LABELS[difficulty]}
    </span>
  );
}
