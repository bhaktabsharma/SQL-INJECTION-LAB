import { Router } from "express";
import { executeLab } from "./respond";
import { renderPage, renderTable, msg, breadcrumbs, escapeHtml } from "./layout";

const router = Router();
const NAV = [{ href: "/", label: "Training Dashboard" }];

// ---------------------------------------------------------------------
// rp01 — GET /reports/revenue?category=
// ---------------------------------------------------------------------
router.get("/reports/revenue", (req, res) => {
  const category = typeof req.query.category === "string" ? req.query.category : "";
  const executed = executeLab("rp01-reporting-feature", req);
  const body = `
    ${breadcrumbs([{ label: "Reporting" }, { label: "Revenue" }])}
    <div class="panel">
      <h1>Revenue by category</h1>
      <p class="lead">Internal report — totals for a single category at a time.</p>
      <form method="GET" action="/reports/revenue">
        <label for="category">Category</label>
        <input type="text" id="category" name="category" value="${escapeHtml(category)}" placeholder="Electronics" />
        <button type="submit">Run report</button>
      </form>
    </div>
    <div class="panel">
      <h2>Report</h2>
      ${executed.publicError ? msg("err", executed.publicError) : renderTable(executed.payload.result as any[], { emptyLabel: "No matching category." })}
    </div>`;
  res.status(executed.status).send(renderPage({ appLabel: "Meridian Reporting", navLinks: NAV, title: "Revenue report", bodyHtml: body }));
});

// ---------------------------------------------------------------------
// a07 — GET /reports/table-summary?view=
// ---------------------------------------------------------------------
router.get("/reports/table-summary", (req, res) => {
  const view = typeof req.query.view === "string" ? req.query.view : "lab_products";
  const executed = executeLab("a07-error-extraction", req);
  const result = executed.payload.result as { table?: string; count?: number } | null;
  const body = `
    ${breadcrumbs([{ label: "Reporting" }, { label: "Table summary" }])}
    <div class="panel">
      <h1>Internal table summary tool</h1>
      <p class="lead">Pick a table name to summarize its row count. Internal tool — not linked from anywhere in the customer-facing app.</p>
      <form method="GET" action="/reports/table-summary">
        <label for="view">Table name</label>
        <input type="text" id="view" name="view" value="${escapeHtml(view)}" />
        <button type="submit">Summarize</button>
      </form>
    </div>
    <div class="panel">
      <h2>Result</h2>
      ${
        executed.status >= 500
          ? `<div class="msg err"><b>Internal Server Error</b><br/><pre class="raw">${escapeHtml(executed.publicError)}</pre></div>`
          : result
          ? `<p class="kv"><b>${escapeHtml(result.table)}</b>: ${escapeHtml(result.count)} row(s)</p>`
          : `<p class="empty">No data.</p>`
      }
    </div>`;
  res.status(executed.status).send(renderPage({ appLabel: "Meridian Reporting", navLinks: NAV, title: "Table summary", bodyHtml: body }));
});

// ---------------------------------------------------------------------
// e01 — GET /system/ping?id=
// ---------------------------------------------------------------------
router.get("/system/ping", (req, res) => {
  const id = typeof req.query.id === "string" ? req.query.id : "1";
  const executed = executeLab("e01-time-blind", req);
  const body = `
    ${breadcrumbs([{ label: "Platform status" }])}
    <div class="panel">
      <h1>Service health check</h1>
      <p class="lead">Lightweight internal ping endpoint. Always responds the same way, no matter the input — timing is the only observable signal here.</p>
      <form method="GET" action="/system/ping">
        <label for="id">Check ID</label>
        <input type="text" id="id" name="id" value="${escapeHtml(id)}" />
        <button type="submit">Ping</button>
      </form>
    </div>
    <div class="panel">
      <h2>Result</h2>
      ${executed.publicError ? msg("err", executed.publicError) : msg("ok", "ok")}
    </div>`;
  res.status(executed.status).send(renderPage({ appLabel: "Meridian Platform Status", navLinks: NAV, title: "Service health", bodyHtml: body }));
});

export default router;
