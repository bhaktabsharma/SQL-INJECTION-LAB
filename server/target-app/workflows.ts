import { Router } from "express";
import { executeLab } from "./respond";
import { renderPage, renderTable, msg, breadcrumbs, escapeHtml } from "./layout";

const router = Router();
const NAV = [{ href: "/", label: "Training Dashboard" }];

// ---------------------------------------------------------------------
// a10 — GET/POST /account/profile (save bio)  +  GET /admin/directory (trigger)
// ---------------------------------------------------------------------
router.get("/account/profile", (_req, res) => {
  const body = `
    ${breadcrumbs([{ label: "Account" }, { label: "Edit profile" }])}
    <div class="panel">
      <h1>Edit your profile</h1>
      <form method="POST" action="/account/profile">
        <label for="bio">Bio</label>
        <textarea id="bio" name="bio" rows="3"></textarea>
        <button type="submit">Save profile</button>
      </form>
    </div>`;
  res.send(renderPage({ appLabel: "Meridian Accounts", navLinks: NAV, title: "Edit profile", bodyHtml: body }));
});
router.post("/account/profile", (req, res) => {
  const bio = typeof req.body?.bio === "string" ? req.body.bio : "";
  req.body = { action: "save_profile", bio };
  const executed = executeLab("a10-second-order-profile", req);
  const body = `
    ${breadcrumbs([{ label: "Account" }, { label: "Edit profile" }])}
    <div class="panel">
      <h1>Edit your profile</h1>
      <form method="POST" action="/account/profile">
        <label for="bio">Bio</label>
        <textarea id="bio" name="bio" rows="3">${escapeHtml(bio)}</textarea>
        <button type="submit">Save profile</button>
      </form>
    </div>
    <div class="panel">
      <h2>Result</h2>
      ${msg("ok", "Profile saved.")}
      <p class="lead">The admin directory (<code>GET /admin/directory</code>) reads bios back later — nothing happens here yet.</p>
    </div>`;
  res.status(executed.status).send(renderPage({ appLabel: "Meridian Accounts", navLinks: NAV, title: "Edit profile", bodyHtml: body }));
});

router.get("/admin/directory", (req, res) => {
  req.body = { action: "view_admin_directory" };
  const executed = executeLab("a10-second-order-profile", req);
  const rows = (executed.payload.result as any[]) ?? [];
  const body = `
    ${breadcrumbs([{ label: "Admin" }, { label: "Directory" }])}
    <div class="panel">
      <h1>Admin directory</h1>
      <p class="lead">Internal staff view — filters the user directory using the currently stored profile bio.</p>
    </div>
    <div class="panel">
      <h2>Matching users</h2>
      ${executed.publicError ? msg("err", executed.publicError) : renderTable(rows, { emptyLabel: "No users matched." })}
    </div>`;
  res.status(executed.status).send(renderPage({ appLabel: "Meridian Admin Console", navLinks: NAV, title: "Admin directory", bodyHtml: body }));
});

// ---------------------------------------------------------------------
// e03 — GET/POST /support/tickets (submit)  +  GET /support/tickets/related (trigger)
// ---------------------------------------------------------------------
router.get("/support/tickets", (_req, res) => {
  const body = `
    ${breadcrumbs([{ label: "Support" }, { label: "New ticket" }])}
    <div class="panel">
      <h1>Submit a support ticket</h1>
      <form method="POST" action="/support/tickets">
        <label for="subject">Subject</label>
        <input type="text" id="subject" name="subject" />
        <button type="submit">Submit ticket</button>
      </form>
    </div>`;
  res.send(renderPage({ appLabel: "Meridian Support", navLinks: NAV, title: "New ticket", bodyHtml: body }));
});
router.post("/support/tickets", (req, res) => {
  const subject = typeof req.body?.subject === "string" ? req.body.subject : "";
  req.body = { action: "submit_ticket", subject };
  const executed = executeLab("e03-second-order-ticket", req);
  const body = `
    ${breadcrumbs([{ label: "Support" }, { label: "New ticket" }])}
    <div class="panel">
      <h1>Submit a support ticket</h1>
      <form method="POST" action="/support/tickets">
        <label for="subject">Subject</label>
        <input type="text" id="subject" name="subject" value="${escapeHtml(subject)}" />
        <button type="submit">Submit ticket</button>
      </form>
    </div>
    <div class="panel">${msg("ok", "Ticket submitted.")}<p class="lead">The "related tickets" view (<code>GET /support/tickets/related</code>) reads this subject back later.</p></div>`;
  res.status(executed.status).send(renderPage({ appLabel: "Meridian Support", navLinks: NAV, title: "New ticket", bodyHtml: body }));
});

router.get("/support/tickets/related", (req, res) => {
  req.body = { action: "view_related" };
  const executed = executeLab("e03-second-order-ticket", req);
  const rows = (executed.payload.result as any[]) ?? [];
  const body = `
    ${breadcrumbs([{ label: "Support" }, { label: "Related tickets" }])}
    <div class="panel">
      <h1>Related tickets</h1>
      <p class="lead">Shows unresolved tickets whose subject resembles your most recent submission.</p>
    </div>
    <div class="panel">
      <h2>Related</h2>
      ${executed.publicError ? msg("err", executed.publicError) : renderTable(rows, { emptyLabel: "No related tickets found." })}
    </div>`;
  res.status(executed.status).send(renderPage({ appLabel: "Meridian Support", navLinks: NAV, title: "Related tickets", bodyHtml: body }));
});

// ---------------------------------------------------------------------
// so01 — GET/POST /account/address (update)  +  GET /orders/nearby (trigger)
// ---------------------------------------------------------------------
router.get("/account/address", (_req, res) => {
  const body = `
    ${breadcrumbs([{ label: "Account" }, { label: "Shipping address" }])}
    <div class="panel">
      <h1>Update shipping address</h1>
      <form method="POST" action="/account/address">
        <label for="address">Address</label>
        <input type="text" id="address" name="address" />
        <button type="submit">Save address</button>
      </form>
    </div>`;
  res.send(renderPage({ appLabel: "Meridian Accounts", navLinks: NAV, title: "Shipping address", bodyHtml: body }));
});
router.post("/account/address", (req, res) => {
  const address = typeof req.body?.address === "string" ? req.body.address : "";
  req.body = { action: "update_address", address };
  const executed = executeLab("so01-address-order-lookup", req);
  const body = `
    ${breadcrumbs([{ label: "Account" }, { label: "Shipping address" }])}
    <div class="panel">
      <h1>Update shipping address</h1>
      <form method="POST" action="/account/address">
        <label for="address">Address</label>
        <input type="text" id="address" name="address" value="${escapeHtml(address)}" />
        <button type="submit">Save address</button>
      </form>
    </div>
    <div class="panel">${msg("ok", "Address updated.")}<p class="lead">The "orders near you" feature (<code>GET /orders/nearby</code>) reuses this address later.</p></div>`;
  res.status(executed.status).send(renderPage({ appLabel: "Meridian Accounts", navLinks: NAV, title: "Shipping address", bodyHtml: body }));
});

router.get("/orders/nearby", (req, res) => {
  req.body = { action: "find_nearby_orders" };
  const executed = executeLab("so01-address-order-lookup", req);
  const rows = (executed.payload.result as any[]) ?? [];
  const body = `
    ${breadcrumbs([{ label: "Orders" }, { label: "Nearby" }])}
    <div class="panel">
      <h1>Orders near you</h1>
      <p class="lead">Finds other orders shipping near your saved address.</p>
    </div>
    <div class="panel">
      <h2>Results</h2>
      ${executed.publicError ? msg("err", executed.publicError) : renderTable(rows, { emptyLabel: "No nearby orders found." })}
    </div>`;
  res.status(executed.status).send(renderPage({ appLabel: "Meridian Retail", navLinks: NAV, title: "Nearby orders", bodyHtml: body }));
});

// ---------------------------------------------------------------------
// so02 — GET/POST /account/preferred-name (set)  +  GET /admin/dashboard (trigger)
// ---------------------------------------------------------------------
router.get("/account/preferred-name", (_req, res) => {
  const body = `
    ${breadcrumbs([{ label: "Account" }, { label: "Preferred name" }])}
    <div class="panel">
      <h1>Preferred name</h1>
      <form method="POST" action="/account/preferred-name">
        <label for="preferredName">Preferred name</label>
        <input type="text" id="preferredName" name="preferredName" />
        <button type="submit">Save</button>
      </form>
    </div>`;
  res.send(renderPage({ appLabel: "Meridian Accounts", navLinks: NAV, title: "Preferred name", bodyHtml: body }));
});
router.post("/account/preferred-name", (req, res) => {
  const preferredName = typeof req.body?.preferredName === "string" ? req.body.preferredName : "";
  req.body = { action: "set_preferred_name", preferredName };
  const executed = executeLab("so02-preferred-name-dashboard", req);
  const body = `
    ${breadcrumbs([{ label: "Account" }, { label: "Preferred name" }])}
    <div class="panel">
      <h1>Preferred name</h1>
      <form method="POST" action="/account/preferred-name">
        <label for="preferredName">Preferred name</label>
        <input type="text" id="preferredName" name="preferredName" value="${escapeHtml(preferredName)}" />
        <button type="submit">Save</button>
      </form>
    </div>
    <div class="panel">${msg("ok", "Saved.")}<p class="lead">The admin dashboard (<code>GET /admin/dashboard</code>) sorts its user list by everyone's preferred name.</p></div>`;
  res.status(executed.status).send(renderPage({ appLabel: "Meridian Accounts", navLinks: NAV, title: "Preferred name", bodyHtml: body }));
});

router.get("/admin/dashboard", (req, res) => {
  req.body = { action: "view_admin_dashboard" };
  const executed = executeLab("so02-preferred-name-dashboard", req);
  const rows = (executed.payload.result as any[]) ?? [];
  const body = `
    ${breadcrumbs([{ label: "Admin" }, { label: "Dashboard" }])}
    <div class="panel">
      <h1>Admin dashboard</h1>
      <p class="lead">User list, sorted by preferred display name. A debug build shows the raw sort key alongside each row.</p>
    </div>
    <div class="panel">
      <h2>Users</h2>
      ${executed.publicError ? msg("err", executed.publicError) : renderTable(rows, { emptyLabel: "No users." })}
    </div>`;
  res.status(executed.status).send(renderPage({ appLabel: "Meridian Admin Console", navLinks: NAV, title: "Admin dashboard", bodyHtml: body }));
});

// ---------------------------------------------------------------------
// p01 — GET/POST /feedback  (single black-box endpoint)
// ---------------------------------------------------------------------
router.get("/feedback", (_req, res) => {
  const body = `
    ${breadcrumbs([{ label: "Feedback" }])}
    <div class="panel">
      <h1>Send us feedback</h1>
      <form method="POST" action="/feedback">
        <label for="name">Name</label>
        <input type="text" id="name" name="name" />
        <label for="email">Email</label>
        <input type="text" id="email" name="email" />
        <label for="message">Message</label>
        <textarea id="message" name="message" rows="4"></textarea>
        <button type="submit">Send feedback</button>
      </form>
    </div>`;
  res.send(renderPage({ appLabel: "Meridian Retail", navLinks: NAV, title: "Feedback", bodyHtml: body }));
});
router.post("/feedback", (req, res) => {
  const name = typeof req.body?.name === "string" ? req.body.name : "";
  const email = typeof req.body?.email === "string" ? req.body.email : "";
  const message = typeof req.body?.message === "string" ? req.body.message : "";
  const executed = executeLab("p01-multi-step", req);
  const body = `
    ${breadcrumbs([{ label: "Feedback" }])}
    <div class="panel">
      <h1>Send us feedback</h1>
      <form method="POST" action="/feedback">
        <label for="name">Name</label>
        <input type="text" id="name" name="name" value="${escapeHtml(name)}" />
        <label for="email">Email</label>
        <input type="text" id="email" name="email" value="${escapeHtml(email)}" />
        <label for="message">Message</label>
        <textarea id="message" name="message" rows="4">${escapeHtml(message)}</textarea>
        <button type="submit">Send feedback</button>
      </form>
    </div>
    <div class="panel">
      <h2>Result</h2>
      ${executed.publicError ? msg("err", executed.publicError) : msg("ok", "Thanks — we've received your feedback.")}
    </div>`;
  res.status(executed.status).send(renderPage({ appLabel: "Meridian Retail", navLinks: NAV, title: "Feedback", bodyHtml: body }));
});

// ---------------------------------------------------------------------
// p03 — GET/POST /leaderboard/display-name (set)  +  GET /leaderboard/rank (trigger)
// ---------------------------------------------------------------------
router.get("/leaderboard/display-name", (_req, res) => {
  const body = `
    ${breadcrumbs([{ label: "Community" }, { label: "Leaderboard name" }])}
    <div class="panel">
      <h1>Set your leaderboard display name</h1>
      <form method="POST" action="/leaderboard/display-name">
        <label for="displayName">Display name</label>
        <input type="text" id="displayName" name="displayName" />
        <button type="submit">Save</button>
      </form>
    </div>`;
  res.send(renderPage({ appLabel: "Meridian Community", navLinks: NAV, title: "Leaderboard name", bodyHtml: body }));
});
router.post("/leaderboard/display-name", (req, res) => {
  const displayName = typeof req.body?.displayName === "string" ? req.body.displayName : "";
  req.body = { action: "set_display_name", displayName };
  const executed = executeLab("p03-chain-scenario", req);
  const body = `
    ${breadcrumbs([{ label: "Community" }, { label: "Leaderboard name" }])}
    <div class="panel">
      <h1>Set your leaderboard display name</h1>
      <form method="POST" action="/leaderboard/display-name">
        <label for="displayName">Display name</label>
        <input type="text" id="displayName" name="displayName" value="${escapeHtml(displayName)}" />
        <button type="submit">Save</button>
      </form>
    </div>
    <div class="panel">${msg("ok", "Saved.")}<p class="lead">Your top-tier eligibility (<code>GET /leaderboard/rank</code>) is recalculated using this name.</p></div>`;
  res.status(executed.status).send(renderPage({ appLabel: "Meridian Community", navLinks: NAV, title: "Leaderboard name", bodyHtml: body }));
});

router.get("/leaderboard/rank", (req, res) => {
  req.body = { action: "check_rank" };
  const executed = executeLab("p03-chain-scenario", req);
  const topTier = (executed.payload.result as { topTier?: boolean })?.topTier;
  const body = `
    ${breadcrumbs([{ label: "Community" }, { label: "Rank" }])}
    <div class="panel">
      <h1>Your rank</h1>
      <p class="lead">Only the very top scorers qualify for "top tier" status.</p>
    </div>
    <div class="panel">
      <h2>Status</h2>
      ${executed.publicError ? msg("err", executed.publicError) : `<span class="badge ${topTier ? "ok" : "err"}">${topTier ? "Top tier" : "Standard"}</span>`}
    </div>`;
  res.status(executed.status).send(renderPage({ appLabel: "Meridian Community", navLinks: NAV, title: "Rank", bodyHtml: body }));
});

export default router;
