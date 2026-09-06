/**
 * Shared, dependency-free HTML rendering for the "target applications".
 *
 * Deliberately NOT React / NOT part of the Vite SPA bundle: these pages
 * are plain server-rendered HTML so that a learner (or Burp, or curl)
 * gets ordinary HTML/HTTP with zero dependency on client-side JS. Forms
 * post with standard HTML <form> semantics as a fallback, progressively
 * enhanced with a tiny inline script for a nicer in-page experience.
 */

export function escapeHtml(input: unknown): string {
  const s = input === null || input === undefined ? "" : String(input);
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const BASE_STYLE = `
  :root {
    --bg: #f6f7f9; --panel: #ffffff; --border: #e2e5ea; --text: #1c2230;
    --muted: #6b7280; --accent: #2f6feb; --accent-ink: #ffffff;
    --danger: #c0392b; --ok: #1a7f4e; --mono: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
  }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background: var(--bg); color: var(--text); }
  header.topbar { background: #14181f; color: #f3f4f6; padding: 0 24px; height: 56px; display: flex; align-items: center; justify-content: space-between; }
  header.topbar .brand { font-weight: 700; letter-spacing: 0.2px; }
  header.topbar .brand small { font-weight: 400; color: #9aa4b2; margin-left: 8px; }
  header.topbar nav a { color: #cbd3e0; text-decoration: none; margin-left: 18px; font-size: 14px; }
  header.topbar nav a:hover { color: #fff; }
  main { max-width: 960px; margin: 0 auto; padding: 32px 24px 64px; }
  .panel { background: var(--panel); border: 1px solid var(--border); border-radius: 8px; padding: 20px 24px; margin-bottom: 20px; }
  h1 { font-size: 20px; margin: 0 0 4px; }
  h2 { font-size: 15px; margin: 0 0 14px; color: #374151; }
  p.lead { color: var(--muted); font-size: 14px; margin: 0 0 24px; }
  label { display: block; font-size: 13px; color: #374151; margin-bottom: 6px; font-weight: 500; }
  input[type=text], input[type=password], input[type=email], input[type=search], select, textarea {
    width: 100%; padding: 9px 11px; border: 1px solid #d1d5db; border-radius: 6px; font-size: 14px; margin-bottom: 14px; font-family: inherit;
  }
  button, .btn {
    background: var(--accent); color: var(--accent-ink); border: none; padding: 9px 16px; border-radius: 6px;
    font-size: 14px; font-weight: 600; cursor: pointer; text-decoration: none; display: inline-block;
  }
  button.secondary, .btn.secondary { background: #eef1f5; color: #1c2230; }
  table { width: 100%; border-collapse: collapse; font-size: 13.5px; }
  th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--border); }
  th { color: var(--muted); font-weight: 600; font-size: 12px; text-transform: uppercase; letter-spacing: 0.03em; }
  .badge { display: inline-block; font-size: 11px; padding: 2px 8px; border-radius: 999px; background: #eef1f5; color: #374151; }
  .badge.ok { background: #e5f6ec; color: var(--ok); }
  .badge.err { background: #fbeae8; color: var(--danger); }
  .msg { padding: 10px 14px; border-radius: 6px; font-size: 13.5px; margin-bottom: 16px; }
  .msg.err { background: #fbeae8; color: var(--danger); border: 1px solid #f3c3bd; }
  .msg.ok { background: #e5f6ec; color: var(--ok); border: 1px solid #b9e5cb; }
  .msg.info { background: #eef3fc; color: #1c4587; border: 1px solid #c9dcf7; }
  .empty { color: var(--muted); font-size: 13.5px; padding: 18px 0; text-align: center; }
  .grid-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 14px; }
  .card { border: 1px solid var(--border); border-radius: 8px; padding: 14px; background: #fff; }
  .card h3 { font-size: 14px; margin: 0 0 4px; }
  .card .price { color: var(--accent); font-weight: 700; font-size: 14px; }
  .card p { color: var(--muted); font-size: 12.5px; margin: 4px 0 0; }
  .breadcrumbs { font-size: 12.5px; color: var(--muted); margin-bottom: 16px; }
  .breadcrumbs a { color: var(--muted); }
  footer.foot { max-width: 960px; margin: 0 auto; padding: 0 24px 40px; color: #9aa0ac; font-size: 12px; }
  code, pre { font-family: var(--mono); }
  pre.raw { background: #0d1117; color: #d8dee9; padding: 14px; border-radius: 6px; overflow-x: auto; font-size: 12.5px; }
  .kv { font-size: 13px; }
  .kv b { color: #374151; }
`;

export interface PageOptions {
  appLabel: string;
  navLinks?: { href: string; label: string }[];
  title: string;
  bodyHtml: string;
  statusNote?: string;
}

export function renderPage(opts: PageOptions): string {
  const nav = (opts.navLinks ?? [])
    .map((l) => `<a href="${escapeHtml(l.href)}">${escapeHtml(l.label)}</a>`)
    .join("");
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(opts.title)} · ${escapeHtml(opts.appLabel)}</title>
<style>${BASE_STYLE}</style>
</head>
<body>
<header class="topbar">
  <div class="brand">${escapeHtml(opts.appLabel)}${opts.statusNote ? `<small>${escapeHtml(opts.statusNote)}</small>` : ""}</div>
  <nav>${nav}</nav>
</header>
<main>
${opts.bodyHtml}
</main>
<footer class="foot">Internal training environment · Not for production use</footer>
</body>
</html>`;
}

export function msg(kind: "err" | "ok" | "info", text: string): string {
  return `<div class="msg ${kind}">${escapeHtml(text)}</div>`;
}

export function renderTable(rows: Record<string, unknown>[], opts?: { emptyLabel?: string }): string {
  if (!rows || rows.length === 0) {
    return `<p class="empty">${escapeHtml(opts?.emptyLabel ?? "No results.")}</p>`;
  }
  const columns = Object.keys(rows[0]);
  const head = columns.map((c) => `<th>${escapeHtml(c)}</th>`).join("");
  const body = rows
    .map((r) => `<tr>${columns.map((c) => `<td>${escapeHtml(r[c])}</td>`).join("")}</tr>`)
    .join("");
  return `<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

export function renderProductCards(rows: { id?: unknown; name?: unknown; description?: unknown; price?: unknown }[]): string {
  if (!rows || rows.length === 0) return `<p class="empty">No products matched.</p>`;
  return `<div class="grid-cards">${rows
    .map(
      (p) => `<div class="card">
        <h3>${escapeHtml(p.name)}</h3>
        <p>${escapeHtml(p.description ?? "")}</p>
        <p class="price">${typeof p.price === "number" ? "$" + p.price.toFixed(2) : escapeHtml(p.price)}</p>
      </div>`
    )
    .join("")}</div>`;
}

export function breadcrumbs(items: { href?: string; label: string }[]): string {
  return `<div class="breadcrumbs">${items
    .map((i) => (i.href ? `<a href="${escapeHtml(i.href)}">${escapeHtml(i.label)}</a>` : escapeHtml(i.label)))
    .join(" &rsaquo; ")}</div>`;
}
