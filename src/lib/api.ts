export type Difficulty = "beginner" | "intermediate" | "advanced" | "expert" | "pro";
export type LabStatus = "available" | "planned";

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
  actions?: { key: string; label: string }[];
  actionFieldKey?: string;
  uiPersona?: "storefront" | "dataConsole" | "preferences" | "headerInspector" | "contactForm";
}

export interface Progress {
  labId: string;
  completed: boolean;
  attempts: number;
  hintsUsed: number;
  xpEarned: number;
  completedAt: string | null;
  exploitConfirmed: boolean;
}

export interface CatalogEntry {
  id: string;
  title: string;
  category: string;
  difficulty: Difficulty;
  inputContext: string;
  xp: number;
  status: LabStatus;
  progress: Progress;
}

export interface TargetRoute {
  labId: string;
  app: string;
  method: "GET" | "POST";
  path: string;
  appLabel: string;
  featureLabel: string;
  secondStep?: { method: "GET" | "POST"; path: string; featureLabel: string };
}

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

export interface ProgressSummary {
  totalLabs: number;
  completed: number;
  remaining: number;
  totalXp: number;
  byDifficulty: Record<Difficulty, { total: number; completed: number }>;
}

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Request failed (${res.status})`);
  }
  return res.json();
}

export const api = {
  getCatalog: () => fetch("/api/labs").then((r) => json<CatalogEntry[]>(r)),

  getSummary: () => fetch("/api/progress/summary").then((r) => json<ProgressSummary>(r)),

  getLab: (id: string) => fetch(`/api/labs/${id}`).then((r) => json<any>(r)),

  interact: (id: string, spec: InteractionSpec, values: Record<string, string>) => {
    const queryParams = new URLSearchParams();
    const bodyObj: Record<string, any> = {};
    const headers: Record<string, string> = {};

    function setNested(obj: Record<string, any>, path: string, value: string) {
      const parts = path.split(".");
      let cursor = obj;
      for (let i = 0; i < parts.length - 1; i++) {
        cursor[parts[i]] = cursor[parts[i]] ?? {};
        cursor = cursor[parts[i]];
      }
      cursor[parts[parts.length - 1]] = value;
    }

    spec.fields.forEach((f) => {
      const v = values[f.key] ?? "";
      if (f.location === "query") queryParams.set(f.key, v);
      else if (f.location === "body") setNested(bodyObj, f.key, v);
      else if (f.location === "header") headers[f.key] = v;
      else if (f.location === "cookie") {
        document.cookie = `${f.key}=${encodeURIComponent(v)}; path=/; SameSite=Lax`;
      }
    });

    const qs = queryParams.toString();
    const url = `/api/labs/${id}/interact${qs ? `?${qs}` : ""}`;

    if (spec.method === "POST") headers["Content-Type"] = "application/json";

    return fetch(url, {
      method: spec.method,
      headers,
      body: spec.method === "POST" ? JSON.stringify(bodyObj) : undefined,
      credentials: "same-origin",
    }).then((r) => json<any>(r));
  },

  requestHint: (id: string) =>
    fetch(`/api/labs/${id}/hint`, { method: "POST" }).then((r) => json<any>(r)),

  // Only succeeds if the server has already recorded exploitConfirmed for
  // this lab — never guessable, never returned by interact().
  revealFlag: (id: string) => fetch(`/api/labs/${id}/reveal-flag`).then((r) => json<{ flag: string }>(r)),

  submitFlag: (id: string, flag: string) =>
    fetch(`/api/labs/${id}/flag`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ flag }),
    }).then((r) => json<{ correct: boolean; progress?: Progress }>(r)),

  resetLab: (id: string) =>
    fetch(`/api/labs/${id}/reset`, { method: "POST" }).then((r) => json<any>(r)),

  getSolution: (id: string) => fetch(`/api/labs/${id}/solution`).then((r) => json<any>(r)),

  // Opt-in only — the frontend must call this explicitly (e.g. the
  // learner clicking "Reveal Developer / Lab Debug View"). Never
  // fetched automatically alongside normal lab data.
  getDebugSnapshot: (id: string): Promise<DebugSnapshot | null> =>
    fetch(`/api/labs/${id}/debug`).then((r) => (r.ok ? r.json() : null)),
};
