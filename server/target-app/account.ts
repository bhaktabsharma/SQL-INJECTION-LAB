import { Router } from "express";
import { executeLab } from "./respond";
import { renderPage, msg, breadcrumbs, escapeHtml } from "./layout";

const router = Router();
const NAV = [{ href: "/", label: "Training Dashboard" }];

// ---------------------------------------------------------------------
// b09 — GET/POST /settings/theme  (cookie: theme)
// ---------------------------------------------------------------------
router.get("/settings/theme", (req, res) => {
  const current = typeof req.cookies?.theme === "string" ? req.cookies.theme : "light";
  const executed = executeLab("b09-cookie-based", req);
  const rows = (executed.payload.result as { theme_name: string; accent_color: string }[]) ?? [];
  const body = `
    ${breadcrumbs([{ label: "Settings" }, { label: "Theme" }])}
    <div class="panel">
      <h1>Appearance</h1>
      <p class="lead">Your theme preference is stored as a cookie (currently: <code>${escapeHtml(current)}</code>).</p>
      <form method="POST" action="/settings/theme">
        <label for="theme">Theme</label>
        <select id="theme" name="theme">
          <option value="light" ${current === "light" ? "selected" : ""}>Light</option>
          <option value="dark" ${current === "dark" ? "selected" : ""}>Dark</option>
          <option value="system" ${current === "system" ? "selected" : ""}>System</option>
        </select>
        <button type="submit">Save preference</button>
      </form>
    </div>
    <div class="panel">
      <h2>Resolved appearance</h2>
      ${executed.publicError ? msg("err", executed.publicError) : rows.length ? `<p class="kv"><b>${escapeHtml(rows[0].theme_name)}</b> — accent <code>${escapeHtml(rows[0].accent_color)}</code></p>` : `<p class="empty">Unrecognized theme — falling back to default.</p>`}
    </div>`;
  res.status(executed.status).send(renderPage({ appLabel: "Meridian Accounts", navLinks: NAV, title: "Theme settings", bodyHtml: body }));
});

router.post("/settings/theme", (req, res) => {
  const theme = typeof req.body?.theme === "string" ? req.body.theme : "light";
  res.cookie("theme", theme, { sameSite: "lax" });
  res.redirect(302, "/settings/theme");
});

// ---------------------------------------------------------------------
// lg01 — GET/POST /settings/language  (cookie: lang)
// ---------------------------------------------------------------------
router.get("/settings/language", (req, res) => {
  const current = typeof req.cookies?.lang === "string" ? req.cookies.lang : "en";
  const executed = executeLab("lg01-language-cookie", req);
  const rows = (executed.payload.result as { welcome_text: string }[]) ?? [];
  const body = `
    ${breadcrumbs([{ label: "Settings" }, { label: "Language" }])}
    <div class="panel">
      <h1>Language</h1>
      <p class="lead">Stored as a cookie (currently: <code>${escapeHtml(current)}</code>).</p>
      <form method="POST" action="/settings/language">
        <label for="lang">Language</label>
        <select id="lang" name="lang">
          <option value="en" ${current === "en" ? "selected" : ""}>English</option>
          <option value="es" ${current === "es" ? "selected" : ""}>Español</option>
          <option value="fr" ${current === "fr" ? "selected" : ""}>Français</option>
        </select>
        <button type="submit">Save</button>
      </form>
    </div>
    <div class="panel">
      <h2>Welcome message</h2>
      ${executed.publicError ? msg("err", executed.publicError) : rows.length ? `<p>${escapeHtml(rows[0].welcome_text)}</p>` : `<p class="empty">No translation available for that language.</p>`}
    </div>`;
  res.status(executed.status).send(renderPage({ appLabel: "Meridian Accounts", navLinks: NAV, title: "Language settings", bodyHtml: body }));
});

router.post("/settings/language", (req, res) => {
  const lang = typeof req.body?.lang === "string" ? req.body.lang : "en";
  res.cookie("lang", lang, { sameSite: "lax" });
  res.redirect(302, "/settings/language");
});

// ---------------------------------------------------------------------
// i02 — GET /pricing/region  (header: X-Client-Region)
// ---------------------------------------------------------------------
router.get("/pricing/region", (req, res) => {
  const region = typeof req.headers["x-client-region"] === "string" ? req.headers["x-client-region"] : "US";
  const executed = executeLab("i02-http-header", req);
  const rows = (executed.payload.result as { region_name: string; multiplier: number }[]) ?? [];
  const body = `
    ${breadcrumbs([{ label: "Pricing" }, { label: "Regional pricing" }])}
    <div class="panel">
      <h1>Regional pricing service</h1>
      <p class="lead">Prices are adjusted based on the <code>X-Client-Region</code> request header, normally set automatically by a region-detection script. Detected region: <code>${escapeHtml(region)}</code>.</p>
      <p class="lead">This header can't be edited by ordinary page navigation — set it directly on the request (curl, Burp Repeater, or devtools) to test other values, e.g.:</p>
      <pre class="raw">curl -H "X-Client-Region: EU" http://localhost:3000/pricing/region</pre>
    </div>
    <div class="panel">
      <h2>Resolved pricing</h2>
      ${executed.publicError ? msg("err", executed.publicError) : rows.length ? `<p class="kv"><b>${escapeHtml(rows[0].region_name)}</b> — multiplier &times;${escapeHtml(rows[0].multiplier)}</p>` : `<p class="empty">Unrecognized or inactive region — default pricing applied.</p>`}
    </div>`;
  res.status(executed.status).send(renderPage({ appLabel: "Meridian Retail", navLinks: NAV, title: "Regional pricing", bodyHtml: body }));
});

// ---------------------------------------------------------------------
// ua01 — GET /support/compatibility  (header: X-Browser-Override)
// ---------------------------------------------------------------------
router.get("/support/compatibility", (req, res) => {
  const ua = typeof req.headers["x-browser-override"] === "string" ? req.headers["x-browser-override"] : "Chrome";
  const executed = executeLab("ua01-user-agent-header", req);
  const rows = (executed.payload.result as { browser_name: string }[]) ?? [];
  const body = `
    ${breadcrumbs([{ label: "Support" }, { label: "Compatibility checker" }])}
    <div class="panel">
      <h1>Browser compatibility checker</h1>
      <p class="lead">A QA/debug tool: send an <code>X-Browser-Override</code> header to force a specific browser-detection result. Detected: <code>${escapeHtml(ua)}</code>.</p>
      <pre class="raw">curl -H "X-Browser-Override: Firefox" http://localhost:3000/support/compatibility</pre>
    </div>
    <div class="panel">
      <h2>Result</h2>
      ${executed.publicError ? msg("err", executed.publicError) : rows.length ? `<p class="kv">${escapeHtml(rows[0].browser_name)}</p>` : `<p class="empty">Unrecognized browser override.</p>`}
    </div>`;
  res.status(executed.status).send(renderPage({ appLabel: "Meridian Support", navLinks: NAV, title: "Compatibility checker", bodyHtml: body }));
});

// ---------------------------------------------------------------------
// a08 — GET /account/loyalty-banner?id=
// ---------------------------------------------------------------------
router.get("/account/loyalty-banner", (req, res) => {
  const id = typeof req.query.id === "string" ? req.query.id : "1";
  const executed = executeLab("a08-content-blind", req);
  const message = (executed.payload.result as { message?: string })?.message ?? "";
  const body = `
    ${breadcrumbs([{ label: "Account" }, { label: "Loyalty status" }])}
    <div class="panel">
      <h1>Loyalty program</h1>
      <form method="GET" action="/account/loyalty-banner">
        <label for="id">Account ID</label>
        <input type="text" id="id" name="id" value="${escapeHtml(id)}" />
        <button type="submit">View status</button>
      </form>
    </div>
    <div class="panel">
      <h2>Your status</h2>
      ${executed.publicError ? msg("err", executed.publicError) : `<p>${escapeHtml(message)}</p>`}
    </div>`;
  res.status(executed.status).send(renderPage({ appLabel: "Meridian Accounts", navLinks: NAV, title: "Loyalty status", bodyHtml: body }));
});

// ---------------------------------------------------------------------
// e02 — GET /account/premium-check?id=
// ---------------------------------------------------------------------
router.get("/account/premium-check", (req, res) => {
  const id = typeof req.query.id === "string" ? req.query.id : "1";
  const executed = executeLab("e02-filtered-blind", req);
  const found = (executed.payload.result as { found?: boolean })?.found;
  const body = `
    ${breadcrumbs([{ label: "Account" }, { label: "Premium status" }])}
    <div class="panel">
      <h1>Premium status check</h1>
      <form method="GET" action="/account/premium-check">
        <label for="id">Account ID</label>
        <input type="text" id="id" name="id" value="${escapeHtml(id)}" />
        <button type="submit">Check</button>
      </form>
    </div>
    <div class="panel">
      <h2>Result</h2>
      ${executed.publicError ? msg("err", executed.publicError) : `<span class="badge ${found ? "ok" : "err"}">${found ? "Premium" : "Not premium"}</span>`}
    </div>`;
  res.status(executed.status).send(renderPage({ appLabel: "Meridian Accounts", navLinks: NAV, title: "Premium status", bodyHtml: body }));
});

export default router;
