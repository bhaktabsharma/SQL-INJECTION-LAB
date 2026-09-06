import { Router } from "express";
import { executeLab, publicJson } from "./respond";
import { renderPage, breadcrumbs, escapeHtml } from "./layout";

const router = Router();
const NAV = [{ href: "/", label: "Training Dashboard" }];

/** A minimal "API Explorer" convenience page for GET on an API path —
 * the actual, realistic way to test these is POSTing JSON directly
 * (curl / Burp Repeater / fetch), which every route below supports
 * natively. This page is optional sugar, not a required workflow. */
function apiExplorerPage(opts: { appLabel: string; path: string; sampleBody: string; description: string }) {
  return renderPage({
    appLabel: opts.appLabel,
    navLinks: NAV,
    title: opts.path,
    bodyHtml: `
      ${breadcrumbs([{ label: "API" }, { label: opts.path }])}
      <div class="panel">
        <h1><code>POST ${escapeHtml(opts.path)}</code></h1>
        <p class="lead">${escapeHtml(opts.description)}</p>
        <pre class="raw">curl -X POST http://localhost:3000${escapeHtml(opts.path)} \\
  -H "Content-Type: application/json" \\
  -d '${escapeHtml(opts.sampleBody)}'</pre>
        <p class="lead">This endpoint only accepts JSON POST requests — send one directly with curl, Burp Repeater, or the form below.</p>
        <form id="f">
          <label for="body">JSON body</label>
          <textarea id="body" rows="4">${escapeHtml(opts.sampleBody)}</textarea>
          <button type="submit">Send</button>
        </form>
        <pre class="raw" id="out" style="margin-top:14px;display:none"></pre>
      </div>
      <script>
        document.getElementById('f').addEventListener('submit', async function (e) {
          e.preventDefault();
          const out = document.getElementById('out');
          try {
            const res = await fetch(${JSON.stringify(opts.path)}, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: document.getElementById('body').value,
            });
            const text = await res.text();
            out.style.display = 'block';
            out.textContent = 'HTTP ' + res.status + '\\n' + text;
          } catch (err) {
            out.style.display = 'block';
            out.textContent = 'Request failed: ' + err;
          }
        });
      </script>`,
  });
}

// ---------------------------------------------------------------------
// e04 — POST /api/v1/products/search  { filters: { category } }
// ---------------------------------------------------------------------
router.get("/api/v1/products/search", (_req, res) => {
  res.send(
    apiExplorerPage({
      appLabel: "Meridian API",
      path: "/api/v1/products/search",
      sampleBody: JSON.stringify({ filters: { category: "Electronics" } }),
      description: "JSON product search API. The filterable field is nested inside a 'filters' object.",
    })
  );
});
router.post("/api/v1/products/search", (req, res) => {
  const executed = executeLab("e04-api-search", req);
  res.status(executed.status).json(publicJson(executed));
});

// ---------------------------------------------------------------------
// bl01 — POST /api/v1/products/bulk  { ids }
// ---------------------------------------------------------------------
router.get("/api/v1/products/bulk", (_req, res) => {
  res.send(
    apiExplorerPage({
      appLabel: "Meridian API",
      path: "/api/v1/products/bulk",
      sampleBody: JSON.stringify({ ids: "1,2,3" }),
      description: "Bulk product-fetch API — takes a set of product IDs and returns matching products.",
    })
  );
});
router.post("/api/v1/products/bulk", (req, res) => {
  const executed = executeLab("bl01-bulk-lookup", req);
  res.status(executed.status).json(publicJson(executed));
});

// ---------------------------------------------------------------------
// de01 — POST /api/v1/search/legacy  { q }  (double URL-decoded)
// ---------------------------------------------------------------------
router.get("/api/v1/search/legacy", (_req, res) => {
  res.send(
    apiExplorerPage({
      appLabel: "Meridian API",
      path: "/api/v1/search/legacy",
      sampleBody: JSON.stringify({ q: "keyboard" }),
      description: "Legacy-format search API retained for an older client. Accepts percent-encoded search text, decoded twice for backwards compatibility.",
    })
  );
});
router.post("/api/v1/search/legacy", (req, res) => {
  const executed = executeLab("de01-double-encoding", req);
  res.status(executed.status).json(publicJson(executed));
});

// ---------------------------------------------------------------------
// p05 — POST /search/filtered  { searchTerm }
// ---------------------------------------------------------------------
router.get("/search/filtered", (_req, res) => {
  res.send(
    apiExplorerPage({
      appLabel: "Meridian Retail",
      path: "/search/filtered",
      sampleBody: JSON.stringify({ searchTerm: "keyboard" }),
      description: "Filtered product search — blocks obviously dangerous characters outright, and decodes percent-encoded search text as a feature (e.g. accented characters).",
    })
  );
});
router.post("/search/filtered", (req, res) => {
  const executed = executeLab("p05-normalization-bypass", req);
  res.status(executed.status).json(publicJson(executed));
});

// ---------------------------------------------------------------------
// p04 — POST /api/v1/customers/verify  { query: { customerId } }
// ---------------------------------------------------------------------
router.get("/api/v1/customers/verify", (_req, res) => {
  res.send(
    apiExplorerPage({
      appLabel: "Meridian API",
      path: "/api/v1/customers/verify",
      sampleBody: JSON.stringify({ query: { customerId: 1 } }),
      description: "Black-box customer verification API. Every error is swallowed; the response envelope is always the same shape.",
    })
  );
});
router.post("/api/v1/customers/verify", (req, res) => {
  const executed = executeLab("p04-blackbox-api", req);
  // Deliberately black-box: always 200, always the same envelope shape,
  // regardless of internal error/exploited state.
  res.status(200).json(executed.payload.result);
});

export default router;
