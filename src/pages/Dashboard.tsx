import { useEffect, useMemo, useState } from "react";
import { api, type CatalogEntry, type ProgressSummary } from "../lib/api";
import { ChallengeCard } from "../components/ChallengeCard";
import { ProgressBar } from "../components/ProgressBar";

const CATEGORY_ORDER = [
  "Fundamentals",
  "Authentication SQL Injection",
  "UNION SQL Injection",
  "Error-Based SQL Injection",
  "Blind SQL Injection",
  "Second-Order SQL Injection",
  "Filter Bypass",
  "Advanced SQL Injection",
  "HTTP/API SQL Injection",
  "Real-World Scenarios",
];

export default function Dashboard() {
  const [labs, setLabs] = useState<CatalogEntry[]>([]);
  const [summary, setSummary] = useState<ProgressSummary | null>(null);
  const [filter, setFilter] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  useEffect(() => {
    api.getCatalog().then(setLabs);
    api.getSummary().then(setSummary);
  }, []);

  const grouped = useMemo(() => {
    const byCategory = new Map<string, CatalogEntry[]>();
    labs
      .filter((l) => l.title.toLowerCase().includes(filter.toLowerCase()))
      .filter((l) => !activeCategory || l.category === activeCategory)
      .forEach((l) => {
        const list = byCategory.get(l.category) ?? [];
        list.push(l);
        byCategory.set(l.category, list);
      });
    return byCategory;
  }, [labs, filter, activeCategory]);

  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      <header className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight">SQL Injection Lab</h1>
        <p className="text-ink-500 text-sm mt-1">
          A hands-on, offline practice environment covering SQL injection from first principles to
          real-world exploitation chains.
        </p>
      </header>

      {summary && (
        <div className="panel p-5 mb-8">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div>
              <p className="text-3xl font-bold font-mono">
                {summary.completed}
                <span className="text-ink-500 text-lg">/{summary.totalLabs}</span>
              </p>
              <p className="text-ink-500 text-xs">Labs completed</p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold font-mono text-signal-teal">{summary.totalXp} XP</p>
              <p className="text-ink-500 text-xs">Total earned</p>
            </div>
          </div>
          <ProgressBar completed={summary.completed} total={summary.totalLabs} />

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 mt-5">
            {(Object.entries(summary.byDifficulty) as [string, { total: number; completed: number }][]).map(
              ([diff, stats]) => (
                <div key={diff}>
                  <p className="text-xs capitalize text-ink-300 mb-1">{diff}</p>
                  <p className="text-xs font-mono text-ink-500 mb-1">
                    {stats.completed}/{stats.total}
                  </p>
                  <ProgressBar completed={stats.completed} total={stats.total} color="bg-signal-blue" />
                </div>
              )
            )}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2 mb-6">
        <input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Search labs…"
          className="bg-surface-900 border border-surface-600 rounded-md px-3 py-2 text-sm w-full sm:w-64 focus:outline-none focus:border-signal-teal"
        />
        <button
          onClick={() => setActiveCategory(null)}
          className={`px-3 py-2 rounded-md text-xs font-medium ${
            !activeCategory ? "bg-signal-teal text-surface-950" : "bg-surface-800 text-ink-300"
          }`}
        >
          All
        </button>
        {CATEGORY_ORDER.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-3 py-2 rounded-md text-xs font-medium ${
              activeCategory === cat ? "bg-signal-teal text-surface-950" : "bg-surface-800 text-ink-300"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="space-y-10">
        {CATEGORY_ORDER.filter((cat) => grouped.has(cat)).map((cat) => (
          <section key={cat}>
            <h2 className="text-sm font-semibold text-ink-300 mb-3">{cat}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {grouped.get(cat)!.map((lab) => (
                <ChallengeCard key={lab.id} lab={lab} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
