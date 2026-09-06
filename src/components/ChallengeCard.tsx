import { Link } from "react-router-dom";
import type { CatalogEntry } from "../lib/api";
import { DifficultyBadge } from "./DifficultyBadge";

export function ChallengeCard({ lab }: { lab: CatalogEntry }) {
  const isPlanned = lab.status === "planned";

  const content = (
    <div
      className={`panel p-4 flex flex-col gap-3 h-full transition ${
        isPlanned ? "opacity-50" : "hover:border-signal-teal/50 hover:-translate-y-0.5"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold text-ink-100 leading-snug">{lab.title}</h3>
        {lab.progress.completed && (
          <span className="text-signal-green text-xs font-medium shrink-0">✓ Done</span>
        )}
      </div>

      <p className="text-ink-500 text-xs">{lab.category}</p>

      <div className="flex items-center justify-between mt-auto pt-2">
        <DifficultyBadge difficulty={lab.difficulty} />
        <span className="text-ink-500 text-xs font-mono">{lab.xp} XP</span>
      </div>

      {isPlanned && (
        <span className="text-xs text-signal-amber font-medium">Coming in a later build phase</span>
      )}
    </div>
  );

  if (isPlanned) return content;

  return (
    <Link to={`/lab/${lab.id}`} className="block h-full">
      {content}
    </Link>
  );
}
