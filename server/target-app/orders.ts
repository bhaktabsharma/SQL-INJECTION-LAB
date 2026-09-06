import { Router } from "express";
import { executeLab } from "./respond";
import { renderPage, renderTable, msg, breadcrumbs, escapeHtml } from "./layout";

const router = Router();
const APP = "Meridian Retail";
const NAV = [{ href: "/", label: "Training Dashboard" }];

function orderLookupPage(opts: {
  path: string;
  labId: string;
  title: string;
  lead: string;
}) {
  return (req: any, res: any) => {
    const orderId = typeof req.query.orderId === "string" ? req.query.orderId : "1";
    const executed = executeLab(opts.labId, req);
    const body = `
      ${breadcrumbs([{ href: "/orders/track", label: "Orders" }, { label: opts.title }])}
      <div class="panel">
        <h1>${escapeHtml(opts.title)}</h1>
        <p class="lead">${escapeHtml(opts.lead)}</p>
        <form method="GET" action="${opts.path}">
          <label for="orderId">Order ID</label>
          <input type="text" id="orderId" name="orderId" value="${escapeHtml(orderId)}" />
          <button type="submit">Look up</button>
        </form>
      </div>
      <div class="panel">
        <h2>Result</h2>
        ${executed.publicError ? msg("err", executed.publicError) : renderTable(executed.payload.result as any[], { emptyLabel: "Order not found." })}
      </div>`;
    res.status(executed.status).send(renderPage({ appLabel: APP, navLinks: NAV, title: opts.title, bodyHtml: body }));
  };
}

router.get(
  "/orders/track",
  orderLookupPage({
    path: "/orders/track",
    labId: "a03-extract-user-data",
    title: "Order tracking",
    lead: "Track a single order by its internal order ID.",
  })
);

router.get(
  "/orders/history",
  orderLookupPage({
    path: "/orders/history",
    labId: "a04-extract-db-info",
    title: "Order history lookup",
    lead: "Look up a past order's history entry by ID.",
  })
);

router.get(
  "/orders/summary",
  orderLookupPage({
    path: "/orders/summary",
    labId: "a05-enumerate-tables",
    title: "Order summary lookup",
    lead: "Look up a condensed summary of a single order.",
  })
);

router.get(
  "/orders/detail",
  orderLookupPage({
    path: "/orders/detail",
    labId: "a06-enumerate-columns",
    title: "Order detail lookup",
    lead: "Look up full detail for a single order.",
  })
);

// ---------------------------------------------------------------------
// p02 — GET /orders/lookup?code=  (tracking-code lookup, blocks spaces)
// ---------------------------------------------------------------------
router.get("/orders/lookup", (req, res) => {
  const code = typeof req.query.code === "string" ? req.query.code : "";
  const executed = executeLab("p02-bug-bounty-order", req);
  const body = `
    ${breadcrumbs([{ href: "/orders/track", label: "Orders" }, { label: "Track by code" }])}
    <div class="panel">
      <h1>Track your order</h1>
      <p class="lead">Enter your tracking code (format: TRK-XXXXX).</p>
      <form method="GET" action="/orders/lookup">
        <label for="code">Tracking code</label>
        <input type="text" id="code" name="code" value="${escapeHtml(code)}" placeholder="TRK-88213" />
        <button type="submit">Track</button>
      </form>
    </div>
    <div class="panel">
      <h2>Result</h2>
      ${executed.publicError ? msg("err", executed.publicError) : renderTable(executed.payload.result as any[], { emptyLabel: "No order found with that tracking code." })}
    </div>`;
  res.status(executed.status).send(renderPage({ appLabel: APP, navLinks: NAV, title: "Track order", bodyHtml: body }));
});

export default router;
