import { Router } from "express";
import { randomBytes } from "node:crypto";
import { executeLab } from "./respond";
import { renderPage, renderTable, msg, breadcrumbs, escapeHtml } from "./layout";

const router = Router();
const NAV = [{ href: "/", label: "Training Dashboard" }];

function loginResultPanel(rows: any[], successRole?: string) {
  if (!rows || rows.length === 0) {
    return { status: 401 as const, html: msg("err", "Invalid username or password.") };
  }
  const row = rows[0];
  if (successRole && row.role !== successRole) {
    return { status: 401 as const, html: msg("err", "Invalid username or password.") };
  }
  return {
    status: 200 as const,
    html: `${msg("ok", `Signed in as ${row.username ?? row.id} (${row.role ?? "user"}).`)}${renderTable(rows)}`,
    row,
  };
}

function loginForm(action: string, extraFields?: string) {
  return `<form method="POST" action="${action}">
    <label for="username">Username</label>
    <input type="text" id="username" name="username" autocomplete="username" />
    <label for="password">Password</label>
    <input type="password" id="password" name="password" autocomplete="current-password" />
    ${extraFields ?? ""}
    <button type="submit">Sign in</button>
  </form>`;
}

// ---------------------------------------------------------------------
// b05 — GET/POST /login
// ---------------------------------------------------------------------
function loginPage(resultHtml?: string) {
  return `
    ${breadcrumbs([{ label: "Sign in" }])}
    <div class="panel">
      <h1>Sign in to Meridian</h1>
      <p class="lead">Access your account, orders, and saved addresses.</p>
      ${loginForm("/login")}
    </div>
    ${resultHtml ? `<div class="panel"><h2>Result</h2>${resultHtml}</div>` : ""}`;
}
router.get("/login", (_req, res) => {
  res.send(renderPage({ appLabel: "Meridian Accounts", navLinks: NAV, title: "Sign in", bodyHtml: loginPage() }));
});
router.post("/login", (req, res) => {
  const executed = executeLab("b05-login-form", req);
  const rows = executed.payload.result as any[];
  const outcome = loginResultPanel(rows);
  if (outcome.status === 200) res.cookie("session", randomBytes(16).toString("hex"), { httpOnly: true, sameSite: "lax" });
  const resultHtml = executed.publicError ? msg("err", executed.publicError) : outcome.html;
  res
    .status(executed.publicError ? executed.status : outcome.status)
    .send(renderPage({ appLabel: "Meridian Accounts", navLinks: NAV, title: "Sign in", bodyHtml: loginPage(resultHtml) }));
});

// ---------------------------------------------------------------------
// i03 — GET/POST /account/signin
// ---------------------------------------------------------------------
function signinPage(resultHtml?: string) {
  return `
    ${breadcrumbs([{ label: "Sign in (alternate)" }])}
    <div class="panel">
      <h1>Sign in</h1>
      <p class="lead">Alternate sign-in endpoint used by the legacy mobile client.</p>
      ${loginForm("/account/signin")}
    </div>
    ${resultHtml ? `<div class="panel"><h2>Result</h2>${resultHtml}</div>` : ""}`;
}
router.get("/account/signin", (_req, res) => {
  res.send(renderPage({ appLabel: "Meridian Accounts", navLinks: NAV, title: "Sign in", bodyHtml: signinPage() }));
});
router.post("/account/signin", (req, res) => {
  const executed = executeLab("i03-username-only", req);
  const rows = executed.payload.result as any[];
  const outcome = loginResultPanel(rows);
  if (outcome.status === 200) res.cookie("session", randomBytes(16).toString("hex"), { httpOnly: true, sameSite: "lax" });
  const resultHtml = executed.publicError ? msg("err", executed.publicError) : outcome.html;
  res
    .status(executed.publicError ? executed.status : outcome.status)
    .send(renderPage({ appLabel: "Meridian Accounts", navLinks: NAV, title: "Sign in", bodyHtml: signinPage(resultHtml) }));
});

// ---------------------------------------------------------------------
// i04 — GET/POST /session/create
// ---------------------------------------------------------------------
function sessionCreatePage(resultHtml?: string) {
  return `
    ${breadcrumbs([{ label: "Session creation" }])}
    <div class="panel">
      <h1>Sign in</h1>
      <p class="lead">Session-creation endpoint backing the "remember me" flow.</p>
      ${loginForm("/session/create")}
    </div>
    ${resultHtml ? `<div class="panel"><h2>Result</h2>${resultHtml}</div>` : ""}`;
}
router.get("/session/create", (_req, res) => {
  res.send(renderPage({ appLabel: "Meridian Accounts", navLinks: NAV, title: "Sign in", bodyHtml: sessionCreatePage() }));
});
router.post("/session/create", (req, res) => {
  const executed = executeLab("i04-password-field", req);
  const rows = executed.payload.result as any[];
  const outcome = loginResultPanel(rows);
  if (outcome.status === 200) res.cookie("session", randomBytes(16).toString("hex"), { httpOnly: true, sameSite: "lax" });
  const resultHtml = executed.publicError ? msg("err", executed.publicError) : outcome.html;
  res
    .status(executed.publicError ? executed.status : outcome.status)
    .send(renderPage({ appLabel: "Meridian Accounts", navLinks: NAV, title: "Sign in", bodyHtml: sessionCreatePage(resultHtml) }));
});

// ---------------------------------------------------------------------
// i05 — GET/POST /merchant/login
// ---------------------------------------------------------------------
function merchantLoginPage(resultHtml?: string) {
  return `
    ${breadcrumbs([{ label: "Merchant sign-in" }])}
    <div class="panel">
      <h1>Merchant Portal</h1>
      <p class="lead">Sign in to manage your storefront listings and orders.</p>
      ${loginForm("/merchant/login")}
    </div>
    ${resultHtml ? `<div class="panel"><h2>Result</h2>${resultHtml}</div>` : ""}`;
}
router.get("/merchant/login", (_req, res) => {
  res.send(renderPage({ appLabel: "Meridian Merchant Portal", navLinks: NAV, title: "Merchant sign-in", bodyHtml: merchantLoginPage() }));
});
router.post("/merchant/login", (req, res) => {
  const executed = executeLab("i05-multi-parameter-login", req);
  const rows = executed.payload.result as any[];
  const outcome = loginResultPanel(rows, "merchant");
  if (outcome.status === 200) res.cookie("merchant_session", randomBytes(16).toString("hex"), { httpOnly: true, sameSite: "lax" });
  const resultHtml = executed.publicError ? msg("err", executed.publicError) : outcome.html;
  res
    .status(executed.publicError ? executed.status : outcome.status)
    .send(
      renderPage({
        appLabel: "Meridian Merchant Portal",
        navLinks: NAV,
        title: "Merchant sign-in",
        bodyHtml: merchantLoginPage(resultHtml),
      })
    );
});

// ---------------------------------------------------------------------
// a01 — GET/POST /admin/session   (token lookup, no username/password form)
// ---------------------------------------------------------------------
function adminSessionPage(token: string, resultHtml?: string) {
  return `
    ${breadcrumbs([{ label: "Admin session" }])}
    <div class="panel">
      <h1>Admin Console</h1>
      <p class="lead">Session-token based access — paste your session token below.</p>
      <form method="POST" action="/admin/session">
        <label for="token">Session token</label>
        <input type="text" id="token" name="token" value="${escapeHtml(token)}" placeholder="sess_..." />
        <button type="submit">Verify</button>
      </form>
      <p class="lead" style="margin-top:10px">Test tokens: sess_alice_a1b2c3 &middot; sess_bob_d4e5f6 (both non-admin)</p>
    </div>
    ${resultHtml ? `<div class="panel"><h2>Result</h2>${resultHtml}</div>` : ""}`;
}
router.get("/admin/session", (_req, res) => {
  res.send(renderPage({ appLabel: "Meridian Admin Console", navLinks: NAV, title: "Admin session", bodyHtml: adminSessionPage("") }));
});
router.post("/admin/session", (req, res) => {
  const token = typeof req.body?.token === "string" ? req.body.token : "";
  const executed = executeLab("a01-admin-auth", req);
  const rows = (executed.payload.result as any[]) ?? [];
  const granted = rows.some((r) => r.role === "admin");
  const resultHtml = executed.publicError ? msg("err", executed.publicError) : granted ? msg("ok", "Admin access granted.") : msg("err", "Access denied.");
  const status = executed.publicError ? executed.status : granted ? 200 : 403;
  res
    .status(status)
    .send(renderPage({ appLabel: "Meridian Admin Console", navLinks: NAV, title: "Admin session", bodyHtml: adminSessionPage(token, resultHtml) }));
});

// ---------------------------------------------------------------------
// a02 — GET/POST /account/authorize
// ---------------------------------------------------------------------
function authorizePage(requestedRole: string, resultHtml?: string) {
  return `
    ${breadcrumbs([{ label: "Sign in" }])}
    <div class="panel">
      <h1>Sign in</h1>
      <p class="lead">Sign in, then request the permission level your integration needs.</p>
      ${loginForm(
        "/account/authorize",
        `<label for="requestedRole">Requested role</label>
         <input type="text" id="requestedRole" name="requestedRole" value="${escapeHtml(requestedRole)}" placeholder="user" />`
      )}
    </div>
    ${resultHtml ? `<div class="panel"><h2>Result</h2>${resultHtml}</div>` : ""}`;
}
router.get("/account/authorize", (_req, res) => {
  res.send(renderPage({ appLabel: "Meridian Accounts", navLinks: NAV, title: "Sign in", bodyHtml: authorizePage("user") }));
});
router.post("/account/authorize", (req, res) => {
  const requestedRole = typeof req.body?.requestedRole === "string" ? req.body.requestedRole : "user";
  const executed = executeLab("a02-role-based-auth", req);
  const result = executed.payload.result as any;
  const invalidCreds = result && typeof result === "object" && "error" in result;
  const resultHtml = executed.publicError
    ? msg("err", executed.publicError)
    : invalidCreds
    ? msg("err", "Invalid credentials.")
    : `${msg("ok", `Signed in as ${escapeHtml(result.loggedInAs)}.`)}${renderTable(result.permissions ?? [], { emptyLabel: "No matching permission level." })}`;
  const status = executed.publicError ? executed.status : invalidCreds ? 401 : 200;
  res
    .status(status)
    .send(renderPage({ appLabel: "Meridian Accounts", navLinks: NAV, title: "Sign in", bodyHtml: authorizePage(requestedRole, resultHtml) }));
});

// ---------------------------------------------------------------------
// bc01 — GET /auth/reset/verify?position=&char=
// ---------------------------------------------------------------------
router.get("/auth/reset/verify", (req, res) => {
  const position = typeof req.query.position === "string" ? req.query.position : "1";
  const char = typeof req.query.char === "string" ? req.query.char : "";
  const executed = executeLab("bc01-blind-char-extraction", req);
  const match = (executed.payload.result as { match?: boolean })?.match;
  const body = `
    ${breadcrumbs([{ label: "Password reset" }])}
    <div class="panel">
      <h1>Password-reset verification</h1>
      <p class="lead">Internal step used by the password-reset flow to verify a recovery character challenge for the admin account.</p>
      <form method="GET" action="/auth/reset/verify">
        <label for="position">Position</label>
        <input type="text" id="position" name="position" value="${escapeHtml(position)}" />
        <label for="char">Character</label>
        <input type="text" id="char" name="char" value="${escapeHtml(char)}" maxlength="1" />
        <button type="submit">Verify</button>
      </form>
    </div>
    <div class="panel">
      <h2>Result</h2>
      ${executed.publicError ? msg("err", executed.publicError) : `<span class="badge ${match ? "ok" : "err"}">${match ? "Match" : "No match"}</span>`}
    </div>`;
  res.status(executed.status).send(renderPage({ appLabel: "Meridian Accounts", navLinks: NAV, title: "Password reset", bodyHtml: body }));
});

export default router;
