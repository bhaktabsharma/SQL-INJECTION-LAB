export function ProgressBar({ completed, total, color = "bg-signal-teal" }: { completed: number; total: number; color?: string }) {
  const pct = total === 0 ? 0 : Math.round((completed / total) * 100);
  return (
    <div className="w-full h-2 bg-surface-800 rounded-full overflow-hidden">
      <div className={`h-full ${color} rounded-full transition-all`} style={{ width: `${pct}%` }} />
    </div>
  );
}
