import { Router } from "express";
import { executeLab } from "./respond";
import { renderPage, renderProductCards, renderTable, msg, breadcrumbs, escapeHtml } from "./layout";

const router = Router();
const APP = "Meridian Retail";
const NAV = [
  { href: "/products", label: "Shop" },
  { href: "/catalog", label: "Catalog" },
  { href: "/search", label: "Search" },
  { href: "/", label: "Training Dashboard" },
];

function searchBox(action: string, name: string, value: string, placeholder: string) {
  return `<form method="GET" action="${action}">
    <label for="q">Search</label>
    <input type="search" id="q" name="${name}" value="${escapeHtml(value)}" placeholder="${escapeHtml(placeholder)}" />
    <button type="submit">Search</button>
  </form>`;
}

// ---------------------------------------------------------------------
// b01 — GET /products/search?q=
// ---------------------------------------------------------------------
router.get("/products/search", (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q : "";
  const executed = executeLab("b01-basic-string", req);
  const body = `
    ${breadcrumbs([{ href: "/products", label: "Shop" }, { label: "Search" }])}
    <div class="panel">
      <h1>Product search</h1>
      <p class="lead">Find products across our full catalog.</p>
      ${searchBox("/products/search", "q", q, "e.g. keyboard")}
    </div>
    <div class="panel">
      <h2>Results</h2>
      ${executed.publicError ? msg(executed.status >= 500 ? "err" : "err", executed.publicError) : renderProductCards(executed.payload.result as any[])}
    </div>`;
  res.status(executed.status).send(renderPage({ appLabel: APP, navLinks: NAV, title: "Product search", bodyHtml: body }));
});

// ---------------------------------------------------------------------
// b02 — GET /products/view?id=
// ---------------------------------------------------------------------
router.get("/products/view", (req, res) => {
  const id = typeof req.query.id === "string" ? req.query.id : "1";
  const executed = executeLab("b02-basic-numeric", req);
  const rows = executed.payload.result as any[];
  const body = `
    ${breadcrumbs([{ href: "/products", label: "Shop" }, { label: "Quick view" }])}
    <div class="panel">
      <h1>Product quick-view</h1>
      <p class="lead">Look up a product instantly by its numeric ID.</p>
      <form method="GET" action="/products/view">
        <label for="id">Product ID</label>
        <input type="text" id="id" name="id" value="${escapeHtml(id)}" />
        <button type="submit">View</button>
      </form>
    </div>
    <div class="panel">
      <h2>Result</h2>
      ${executed.publicError ? msg("err", executed.publicError) : renderProductCards(rows)}
    </div>`;
  res.status(executed.status).send(renderPage({ appLabel: APP, navLinks: NAV, title: "Quick view", bodyHtml: body }));
});

// ---------------------------------------------------------------------
// b03 — GET /products?catId=
// ---------------------------------------------------------------------
router.get("/products", (req, res) => {
  const catId = typeof req.query.catId === "string" ? req.query.catId : "1";
  const executed = executeLab("b03-get-parameter", req);
  const body = `
    ${breadcrumbs([{ label: "Shop" }])}
    <div class="panel">
      <h1>Shop by category</h1>
      <p class="lead">Browsing category ID ${escapeHtml(catId)}.</p>
      <form method="GET" action="/products">
        <label for="catId">Category ID</label>
        <input type="text" id="catId" name="catId" value="${escapeHtml(catId)}" />
        <button type="submit">Browse</button>
      </form>
    </div>
    <div class="panel">
      <h2>Products</h2>
      ${executed.publicError ? msg("err", executed.publicError) : renderProductCards(executed.payload.result as any[])}
    </div>`;
  res.status(executed.status).send(renderPage({ appLabel: APP, navLinks: NAV, title: "Shop", bodyHtml: body }));
});

// ---------------------------------------------------------------------
// b04 — GET/POST /signup/check-username
// ---------------------------------------------------------------------
router.get("/signup/check-username", (_req, res) => {
  const body = `
    ${breadcrumbs([{ label: "Create account" }])}
    <div class="panel">
      <h1>Create your account</h1>
      <p class="lead">Check whether a username is already taken before you continue.</p>
      <form method="POST" action="/signup/check-username">
        <label for="username">Desired username</label>
        <input type="text" id="username" name="username" />
        <button type="submit">Check availability</button>
      </form>
    </div>`;
  res.send(renderPage({ appLabel: APP, navLinks: NAV, title: "Create account", bodyHtml: body }));
});
router.post("/signup/check-username", (req, res) => {
  const username = typeof req.body?.username === "string" ? req.body.username : "";
  const executed = executeLab("b04-post-parameter", req);
  const rows = executed.payload.result as any[];
  const body = `
    ${breadcrumbs([{ label: "Create account" }])}
    <div class="panel">
      <h1>Create your account</h1>
      <p class="lead">Check whether a username is already taken before you continue.</p>
      <form method="POST" action="/signup/check-username">
        <label for="username">Desired username</label>
        <input type="text" id="username" name="username" value="${escapeHtml(username)}" />
        <button type="submit">Check availability</button>
      </form>
    </div>
    <div class="panel">
      <h2>Result</h2>
      ${
        executed.publicError
          ? msg("err", executed.publicError)
          : rows.length === 0
          ? msg("ok", "Username is available.")
          : renderTable(rows, { emptyLabel: "Username is available." })
      }
    </div>`;
  res.status(executed.status).send(renderPage({ appLabel: APP, navLinks: NAV, title: "Create account", bodyHtml: body }));
});

// ---------------------------------------------------------------------
// b06 — GET /search?q=  (site-wide search: name OR description)
// ---------------------------------------------------------------------
router.get("/search", (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q : "";
  const executed = executeLab("b06-search-parameter", req);
  const body = `
    ${breadcrumbs([{ label: "Search" }])}
    <div class="panel">
      <h1>Search Meridian</h1>
      <p class="lead">Search across product names and descriptions site-wide.</p>
      ${searchBox("/search", "q", q, "e.g. wireless")}
    </div>
    <div class="panel">
      <h2>Results</h2>
      ${executed.publicError ? msg("err", executed.publicError) : renderProductCards(executed.payload.result as any[])}
    </div>`;
  res.status(executed.status).send(renderPage({ appLabel: APP, navLinks: NAV, title: "Search", bodyHtml: body }));
});

// ---------------------------------------------------------------------
// b08 — GET /catalog?category=
// ---------------------------------------------------------------------
router.get("/catalog", (req, res) => {
  const cat = typeof req.query.cat === "string" ? req.query.cat : "";
  const executed = executeLab("b08-category-parameter", req);
  const body = `
    ${breadcrumbs([{ label: "Catalog" }])}
    <div class="panel">
      <h1>Catalog</h1>
      <p class="lead">Browse the full catalog by category name.</p>
      <form method="GET" action="/catalog">
        <label for="cat">Category</label>
        <input type="text" id="cat" name="cat" value="${escapeHtml(cat)}" placeholder="e.g. Electronics" />
        <button type="submit">Browse</button>
      </form>
      <p class="lead" style="margin-top:8px">Try: Electronics &middot; Books &middot; Home &amp; Garden &middot; Toys</p>
    </div>
    <div class="panel">
      <h2>Products</h2>
      ${executed.publicError ? msg("err", executed.publicError) : renderProductCards(executed.payload.result as any[])}
    </div>`;
  res.status(executed.status).send(renderPage({ appLabel: APP, navLinks: NAV, title: "Catalog", bodyHtml: body }));
});

// ---------------------------------------------------------------------
// cq01 — GET /catalog/member?catId=
// ---------------------------------------------------------------------
router.get("/catalog/member", (req, res) => {
  const catId = typeof req.query.catId === "string" ? req.query.catId : "1";
  const executed = executeLab("cq01-complex-query", req);
  const body = `
    ${breadcrumbs([{ href: "/catalog", label: "Catalog" }, { label: "Member pricing" }])}
    <div class="panel">
      <h1>Member catalog filter</h1>
      <p class="lead">Members-only view, restricted to a single category at a time.</p>
      <form method="GET" action="/catalog/member">
        <label for="catId">Category ID</label>
        <input type="text" id="catId" name="catId" value="${escapeHtml(catId)}" />
        <button type="submit">Apply filter</button>
      </form>
    </div>
    <div class="panel">
      <h2>Products</h2>
      ${executed.publicError ? msg("err", executed.publicError) : renderProductCards(executed.payload.result as any[])}
    </div>`;
  res.status(executed.status).send(renderPage({ appLabel: APP, navLinks: NAV, title: "Member catalog", bodyHtml: body }));
});

// ---------------------------------------------------------------------
// dc01 — GET /products/highlight?highlight=
// ---------------------------------------------------------------------
router.get("/products/highlight", (req, res) => {
  const highlight = typeof req.query.highlight === "string" ? req.query.highlight : "name";
  const executed = executeLab("dc01-dynamic-column", req);
  const rows = (executed.payload.result as any[]) ?? [];
  const body = `
    ${breadcrumbs([{ href: "/products", label: "Shop" }, { label: "Listing" }])}
    <div class="panel">
      <h1>Product listing</h1>
      <p class="lead">Choose which field to highlight in the listing view.</p>
      <form method="GET" action="/products/highlight">
        <label for="highlight">Highlight field</label>
        <select id="highlight" name="highlight">
          <option value="name" ${highlight === "name" ? "selected" : ""}>name</option>
          <option value="price" ${highlight === "price" ? "selected" : ""}>price</option>
        </select>
        <button type="submit">Apply</button>
      </form>
    </div>
    <div class="panel">
      <h2>Listing</h2>
      ${executed.publicError ? msg("err", executed.publicError) : renderTable(rows, { emptyLabel: "No products." })}
    </div>`;
  res.status(executed.status).send(renderPage({ appLabel: APP, navLinks: NAV, title: "Listing", bodyHtml: body }));
});

// ---------------------------------------------------------------------
// e05 — GET /products/sku?sku=
// ---------------------------------------------------------------------
router.get("/products/sku", (req, res) => {
  const sku = typeof req.query.sku === "string" ? req.query.sku : "1";
  const executed = executeLab("e05-union-filter-bypass", req);
  const body = `
    ${breadcrumbs([{ href: "/products", label: "Shop" }, { label: "SKU lookup" }])}
    <div class="panel">
      <h1>SKU lookup</h1>
      <p class="lead">Look up a product directly by its internal SKU number.</p>
      <form method="GET" action="/products/sku">
        <label for="sku">SKU</label>
        <input type="text" id="sku" name="sku" value="${escapeHtml(sku)}" />
        <button type="submit">Look up</button>
      </form>
    </div>
    <div class="panel">
      <h2>Result</h2>
      ${executed.publicError ? msg("err", executed.publicError) : renderTable(executed.payload.result as any[], { emptyLabel: "No product with that SKU." })}
    </div>`;
  res.status(executed.status).send(renderPage({ appLabel: APP, navLinks: NAV, title: "SKU lookup", bodyHtml: body }));
});

// ---------------------------------------------------------------------
// cs01 — GET /products/sku-check?id=
// ---------------------------------------------------------------------
router.get("/products/sku-check", (req, res) => {
  const id = typeof req.query.id === "string" ? req.query.id : "1";
  const executed = executeLab("cs01-case-sensitivity-bypass", req);
  const body = `
    ${breadcrumbs([{ href: "/products", label: "Shop" }, { label: "SKU availability" }])}
    <div class="panel">
      <h1>SKU availability check</h1>
      <p class="lead">Quickly confirm whether a SKU exists in the system.</p>
      <form method="GET" action="/products/sku-check">
        <label for="id">SKU / ID</label>
        <input type="text" id="id" name="id" value="${escapeHtml(id)}" />
        <button type="submit">Check</button>
      </form>
    </div>
    <div class="panel">
      <h2>Result</h2>
      ${executed.publicError ? msg("err", executed.publicError) : renderTable(executed.payload.result as any[], { emptyLabel: "Not found." })}
    </div>`;
  res.status(executed.status).send(renderPage({ appLabel: APP, navLinks: NAV, title: "SKU availability", bodyHtml: body }));
});

// ---------------------------------------------------------------------
// i06 — GET /products/lookup?id=
// ---------------------------------------------------------------------
router.get("/products/lookup", (req, res) => {
  const id = typeof req.query.id === "string" ? req.query.id : "1";
  const executed = executeLab("i06-column-count", req);
  const body = `
    ${breadcrumbs([{ href: "/products", label: "Shop" }, { label: "Lookup" }])}
    <div class="panel">
      <h1>Product lookup</h1>
      <form method="GET" action="/products/lookup">
        <label for="id">Product ID</label>
        <input type="text" id="id" name="id" value="${escapeHtml(id)}" />
        <button type="submit">Look up</button>
      </form>
    </div>
    <div class="panel">
      <h2>Result</h2>
      ${executed.publicError ? msg("err", executed.publicError) : renderTable(executed.payload.result as any[], { emptyLabel: "No matching product." })}
    </div>`;
  res.status(executed.status).send(renderPage({ appLabel: APP, navLinks: NAV, title: "Lookup", bodyHtml: body }));
});

// ---------------------------------------------------------------------
// i07 — GET /products/preview?id=
// ---------------------------------------------------------------------
router.get("/products/preview", (req, res) => {
  const id = typeof req.query.id === "string" ? req.query.id : "1";
  const executed = executeLab("i07-displayable-column", req);
  const rows = (executed.payload.result as { display: string }[]) ?? [];
  const body = `
    ${breadcrumbs([{ href: "/products", label: "Shop" }, { label: "Preview" }])}
    <div class="panel">
      <h1>Product preview widget</h1>
      <p class="lead">Embeddable single-line preview, used on partner sites.</p>
      <form method="GET" action="/products/preview">
        <label for="id">Product ID</label>
        <input type="text" id="id" name="id" value="${escapeHtml(id)}" />
        <button type="submit">Preview</button>
      </form>
    </div>
    <div class="panel">
      <h2>Preview</h2>
      ${
        executed.publicError
          ? msg("err", executed.publicError)
          : rows.length
          ? `<ul>${rows.map((r) => `<li>${escapeHtml(r.display)}</li>`).join("")}</ul>`
          : `<p class="empty">Nothing to preview.</p>`
      }
    </div>`;
  res.status(executed.status).send(renderPage({ appLabel: APP, navLinks: NAV, title: "Preview", bodyHtml: body }));
});

// ---------------------------------------------------------------------
// i08 — GET /products/detail?id=
// ---------------------------------------------------------------------
router.get("/products/detail", (req, res) => {
  const id = typeof req.query.id === "string" ? req.query.id : "1";
  const executed = executeLab("i08-basic-union", req);
  const body = `
    ${breadcrumbs([{ href: "/products", label: "Shop" }, { label: "Detail" }])}
    <div class="panel">
      <h1>Product detail (API-backed)</h1>
      <p class="lead">Same detail data the storefront widget fetches client-side.</p>
      <form method="GET" action="/products/detail">
        <label for="id">Product ID</label>
        <input type="text" id="id" name="id" value="${escapeHtml(id)}" />
        <button type="submit">Fetch</button>
      </form>
    </div>
    <div class="panel">
      <h2>Result</h2>
      ${executed.publicError ? msg("err", executed.publicError) : renderTable(executed.payload.result as any[], { emptyLabel: "Not found." })}
    </div>`;
  res.status(executed.status).send(renderPage({ appLabel: APP, navLinks: NAV, title: "Detail", bodyHtml: body }));
});

// ---------------------------------------------------------------------
// i10 — GET /products/availability?id=
// ---------------------------------------------------------------------
router.get("/products/availability", (req, res) => {
  const id = typeof req.query.id === "string" ? req.query.id : "1";
  const executed = executeLab("i10-boolean-blind", req);
  const found = (executed.payload.result as { found?: boolean })?.found;
  const body = `
    ${breadcrumbs([{ href: "/products", label: "Shop" }, { label: "Availability" }])}
    <div class="panel">
      <h1>Stock availability checker</h1>
      <p class="lead">Enter a product ID to check whether it's currently in stock. No other details are shown.</p>
      <form method="GET" action="/products/availability">
        <label for="id">Product ID</label>
        <input type="text" id="id" name="id" value="${escapeHtml(id)}" />
        <button type="submit">Check</button>
      </form>
    </div>
    <div class="panel">
      <h2>Status</h2>
      ${executed.publicError ? msg("err", executed.publicError) : `<span class="badge ${found ? "ok" : "err"}">${found ? "In stock" : "Not found"}</span>`}
    </div>`;
  res.status(executed.status).send(renderPage({ appLabel: APP, navLinks: NAV, title: "Availability", bodyHtml: body }));
});

// ---------------------------------------------------------------------
// a09 — GET /products/count?id=
// ---------------------------------------------------------------------
router.get("/products/count", (req, res) => {
  const id = typeof req.query.id === "string" ? req.query.id : "1";
  const executed = executeLab("a09-length-blind", req);
  const itemCount = (executed.payload.result as { itemCount?: number })?.itemCount;
  const body = `
    ${breadcrumbs([{ href: "/products", label: "Shop" }, { label: "Item count" }])}
    <div class="panel">
      <h1>Item count widget</h1>
      <p class="lead">A minimal widget used elsewhere on the site to show match counts — no product data, just a number.</p>
      <form method="GET" action="/products/count">
        <label for="id">Product ID</label>
        <input type="text" id="id" name="id" value="${escapeHtml(id)}" />
        <button type="submit">Count</button>
      </form>
    </div>
    <div class="panel">
      <h2>Matches</h2>
      ${executed.publicError ? msg("err", executed.publicError) : `<p class="kv"><b>${escapeHtml(itemCount ?? 0)}</b> item(s)</p>`}
    </div>`;
  res.status(executed.status).send(renderPage({ appLabel: APP, navLinks: NAV, title: "Item count", bodyHtml: body }));
});

// ---------------------------------------------------------------------
// lo01 — GET /products/page?offset=
// ---------------------------------------------------------------------
router.get("/products/page", (req, res) => {
  const offset = typeof req.query.offset === "string" ? req.query.offset : "0";
  const executed = executeLab("lo01-limit-offset", req);
  const body = `
    ${breadcrumbs([{ href: "/products", label: "Shop" }, { label: "Listing" }])}
    <div class="panel">
      <h1>Product listing</h1>
      <p class="lead">Six items per page.</p>
      <form method="GET" action="/products/page">
        <label for="offset">Offset</label>
        <input type="text" id="offset" name="offset" value="${escapeHtml(offset)}" />
        <button type="submit">Go</button>
      </form>
    </div>
    <div class="panel">
      <h2>Products</h2>
      ${executed.publicError ? msg("err", executed.publicError) : renderTable(executed.payload.result as any[], { emptyLabel: "No products." })}
    </div>`;
  res.status(executed.status).send(renderPage({ appLabel: APP, navLinks: NAV, title: "Listing", bodyHtml: body }));
});

// ---------------------------------------------------------------------
// ob01 — GET /products/sorted?sort=
// ---------------------------------------------------------------------
router.get("/products/sorted", (req, res) => {
  const sort = typeof req.query.sort === "string" ? req.query.sort : "name";
  const executed = executeLab("ob01-order-by-blind", req);
  const body = `
    ${breadcrumbs([{ href: "/products", label: "Shop" }, { label: "Sorted listing" }])}
    <div class="panel">
      <h1>Product listing</h1>
      <form method="GET" action="/products/sorted">
        <label for="sort">Sort by</label>
        <select id="sort" name="sort">
          <option value="name" ${sort === "name" ? "selected" : ""}>Name</option>
          <option value="price" ${sort === "price" ? "selected" : ""}>Price</option>
        </select>
        <button type="submit">Apply</button>
      </form>
    </div>
    <div class="panel">
      <h2>Products</h2>
      ${executed.publicError ? msg("err", executed.publicError) : renderTable(executed.payload.result as any[], { emptyLabel: "No products." })}
    </div>`;
  res.status(executed.status).send(renderPage({ appLabel: APP, navLinks: NAV, title: "Sorted listing", bodyHtml: body }));
});

// ---------------------------------------------------------------------
// b10 — GET/POST /checkout/apply-tier
// ---------------------------------------------------------------------
router.get("/checkout/apply-tier", (_req, res) => {
  const body = `
    ${breadcrumbs([{ label: "Checkout" }])}
    <div class="panel">
      <h1>Checkout</h1>
      <p class="lead">Your cart's pricing tier is applied automatically at checkout.</p>
      <form method="POST" action="/checkout/apply-tier">
        <label>Items</label>
        <p class="kv">Wireless Headphones &times;1 — $89.99</p>
        <input type="hidden" name="promoTier" value="standard" />
        <button type="submit">Continue to payment</button>
      </form>
    </div>`;
  res.send(renderPage({ appLabel: APP, navLinks: NAV, title: "Checkout", bodyHtml: body }));
});
router.post("/checkout/apply-tier", (req, res) => {
  const promoTier = typeof req.body?.promoTier === "string" ? req.body.promoTier : "standard";
  const executed = executeLab("b10-hidden-parameter", req);
  const body = `
    ${breadcrumbs([{ label: "Checkout" }])}
    <div class="panel">
      <h1>Checkout</h1>
      <p class="lead">Your cart's pricing tier is applied automatically at checkout.</p>
      <form method="POST" action="/checkout/apply-tier">
        <label>Items</label>
        <p class="kv">Wireless Headphones &times;1 — $89.99</p>
        <input type="hidden" name="promoTier" value="${escapeHtml(promoTier)}" />
        <button type="submit">Continue to payment</button>
      </form>
    </div>
    <div class="panel">
      <h2>Applied pricing tier</h2>
      ${executed.publicError ? msg("err", executed.publicError) : renderTable(executed.payload.result as any[], { emptyLabel: "No matching tier — standard pricing applied." })}
    </div>`;
  res.status(executed.status).send(renderPage({ appLabel: APP, navLinks: NAV, title: "Checkout", bodyHtml: body }));
});

// ---------------------------------------------------------------------
// i01 — GET /referrals/redeem?ref=
// ---------------------------------------------------------------------
router.get("/referrals/redeem", (req, res) => {
  const ref = typeof req.query.ref === "string" ? req.query.ref : "";
  const executed = executeLab("i01-url-parameter", req);
  const body = `
    ${breadcrumbs([{ label: "Referrals" }])}
    <div class="panel">
      <h1>Redeem a referral code</h1>
      <p class="lead">Got a referral link from a friend? Redeem it here.</p>
      <form method="GET" action="/referrals/redeem">
        <label for="ref">Referral code</label>
        <input type="text" id="ref" name="ref" value="${escapeHtml(ref)}" placeholder="e.g. SAVE10" />
        <button type="submit">Redeem</button>
      </form>
    </div>
    <div class="panel">
      <h2>Result</h2>
      ${executed.publicError ? msg("err", executed.publicError) : renderTable(executed.payload.result as any[], { emptyLabel: "That code isn't valid or has expired." })}
    </div>`;
  res.status(executed.status).send(renderPage({ appLabel: APP, navLinks: NAV, title: "Referrals", bodyHtml: body }));
});

// ---------------------------------------------------------------------
// i09 — GET /products/quick-check?id=
// ---------------------------------------------------------------------
router.get("/products/quick-check", (req, res) => {
  const id = typeof req.query.id === "string" ? req.query.id : "1";
  const executed = executeLab("i09-error-discovery", req);
  const body = `
    ${breadcrumbs([{ href: "/products", label: "Shop" }, { label: "Quick check" }])}
    <div class="panel">
      <h1>Product quick-check</h1>
      <p class="lead">A lightweight existence check used by the mobile app.</p>
      <form method="GET" action="/products/quick-check">
        <label for="id">Product ID</label>
        <input type="text" id="id" name="id" value="${escapeHtml(id)}" />
        <button type="submit">Check</button>
      </form>
    </div>
    <div class="panel">
      <h2>Result</h2>
      ${
        executed.status >= 500
          ? `<div class="msg err"><b>Internal Server Error</b><br/><pre class="raw">${escapeHtml(executed.publicError)}</pre></div>`
          : renderTable(executed.payload.result as any[], { emptyLabel: "Not found." })
      }
    </div>`;
  res.status(executed.status).send(renderPage({ appLabel: APP, navLinks: NAV, title: "Quick check", bodyHtml: body }));
});

// ---------------------------------------------------------------------
// b07 — GET /products/:id   (MUST be registered last: catches every
// other /products/<literal> path above if registered earlier)
// ---------------------------------------------------------------------
router.get("/products/:id", (req, res) => {
  req.query.id = req.params.id;
  const executed = executeLab("b07-product-id", req);
  const rows = (executed.payload.result as any[]) ?? [];
  const body = `
    ${breadcrumbs([{ href: "/products", label: "Shop" }, { label: `Product #${escapeHtml(req.params.id)}` }])}
    <div class="panel">
      <h1>Product detail</h1>
      ${executed.publicError ? msg("err", executed.publicError) : renderProductCards(rows)}
      ${!executed.publicError && rows.length === 0 ? `<p class="empty">This product doesn't exist or is unavailable.</p>` : ""}
    </div>`;
  const status = executed.status === 200 && rows.length === 0 ? 404 : executed.status;
  res.status(status).send(renderPage({ appLabel: APP, navLinks: NAV, title: `Product #${req.params.id}`, bodyHtml: body }));
});

export default router;
