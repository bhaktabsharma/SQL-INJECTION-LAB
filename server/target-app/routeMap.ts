/**
 * TARGET APPLICATION ROUTE MAP
 * -----------------------------
 * Single source of truth mapping every lab ID to the realistic HTTP
 * route it's actually exposed on in the "real" target application —
 * as opposed to the internal lab-engine endpoint
 * (`/api/labs/:id/interact`), which still exists for the legacy
 * in-page quick tester but is no longer the primary workflow.
 *
 * Each app router (see the sibling files in this folder) imports its
 * own routes from here, so the path a learner sees in the browser /
 * Burp / curl and the path this map advertises (e.g. via
 * `GET /api/labs/:id` -> targetRoute, used to build the "Open target
 * application" link) can never drift apart.
 */

export type TargetApp =
  | "storefront"
  | "auth"
  | "account"
  | "workflows"
  | "orders"
  | "reports"
  | "api";

export interface TargetRouteEntry {
  labId: string;
  app: TargetApp;
  method: "GET" | "POST";
  /** The primary route a learner opens to start working the lab. */
  path: string;
  /** Human label for the "Open target application" link/button. */
  appLabel: string;
  /** Short description of what real feature this route represents. */
  featureLabel: string;
  /** For genuine multi-step (second-order / stored) labs: the second
   * real route that triggers the vulnerable reuse of stored data. */
  secondStep?: { method: "GET" | "POST"; path: string; featureLabel: string };
}

export const targetRoutes: TargetRouteEntry[] = [
  // ---------------- Storefront (Meridian Retail) ----------------
  { labId: "b01-basic-string", app: "storefront", method: "GET", path: "/products/search", appLabel: "Meridian Retail", featureLabel: "Product search" },
  { labId: "b02-basic-numeric", app: "storefront", method: "GET", path: "/products/view", appLabel: "Meridian Retail", featureLabel: "Product quick-view" },
  { labId: "b03-get-parameter", app: "storefront", method: "GET", path: "/products", appLabel: "Meridian Retail", featureLabel: "Category browse" },
  { labId: "b04-post-parameter", app: "storefront", method: "POST", path: "/signup/check-username", appLabel: "Meridian Retail", featureLabel: "Signup username check" },
  { labId: "b06-search-parameter", app: "storefront", method: "GET", path: "/search", appLabel: "Meridian Retail", featureLabel: "Site-wide search" },
  { labId: "b07-product-id", app: "storefront", method: "GET", path: "/products/:id", appLabel: "Meridian Retail", featureLabel: "Product detail page" },
  { labId: "b08-category-parameter", app: "storefront", method: "GET", path: "/catalog", appLabel: "Meridian Retail", featureLabel: "Catalog navigation" },
  { labId: "b10-hidden-parameter", app: "storefront", method: "POST", path: "/checkout/apply-tier", appLabel: "Meridian Retail", featureLabel: "Checkout pricing tier" },
  { labId: "i01-url-parameter", app: "storefront", method: "GET", path: "/referrals/redeem", appLabel: "Meridian Retail", featureLabel: "Referral code redemption" },
  { labId: "cq01-complex-query", app: "storefront", method: "GET", path: "/catalog/member", appLabel: "Meridian Retail", featureLabel: "Member catalog filter" },
  { labId: "dc01-dynamic-column", app: "storefront", method: "GET", path: "/products/highlight", appLabel: "Meridian Retail", featureLabel: "Product listing (configurable highlight field)" },
  { labId: "e05-union-filter-bypass", app: "storefront", method: "GET", path: "/products/sku", appLabel: "Meridian Retail", featureLabel: "SKU lookup" },
  { labId: "cs01-case-sensitivity-bypass", app: "storefront", method: "GET", path: "/products/sku-check", appLabel: "Meridian Retail", featureLabel: "SKU availability check" },
  { labId: "i06-column-count", app: "storefront", method: "GET", path: "/products/lookup", appLabel: "Meridian Retail", featureLabel: "Product lookup" },
  { labId: "i07-displayable-column", app: "storefront", method: "GET", path: "/products/preview", appLabel: "Meridian Retail", featureLabel: "Product preview widget" },
  { labId: "i08-basic-union", app: "storefront", method: "GET", path: "/products/detail", appLabel: "Meridian Retail", featureLabel: "Product detail (API-backed)" },
  { labId: "i10-boolean-blind", app: "storefront", method: "GET", path: "/products/availability", appLabel: "Meridian Retail", featureLabel: "Stock availability checker" },
  { labId: "a09-length-blind", app: "storefront", method: "GET", path: "/products/count", appLabel: "Meridian Retail", featureLabel: "Item count widget" },
  { labId: "lo01-limit-offset", app: "storefront", method: "GET", path: "/products/page", appLabel: "Meridian Retail", featureLabel: "Product listing pagination" },
  { labId: "ob01-order-by-blind", app: "storefront", method: "GET", path: "/products/sorted", appLabel: "Meridian Retail", featureLabel: "Product listing sort" },
  { labId: "i09-error-discovery", app: "storefront", method: "GET", path: "/products/quick-check", appLabel: "Meridian Retail", featureLabel: "Product quick-check widget" },

  // ---------------- Auth (Meridian accounts / admin / merchant) ----------------
  { labId: "b05-login-form", app: "auth", method: "POST", path: "/login", appLabel: "Meridian Accounts", featureLabel: "Customer sign-in" },
  { labId: "i03-username-only", app: "auth", method: "POST", path: "/account/signin", appLabel: "Meridian Accounts", featureLabel: "Alternate sign-in endpoint" },
  { labId: "i04-password-field", app: "auth", method: "POST", path: "/session/create", appLabel: "Meridian Accounts", featureLabel: "Session creation endpoint" },
  { labId: "i05-multi-parameter-login", app: "auth", method: "POST", path: "/merchant/login", appLabel: "Meridian Merchant Portal", featureLabel: "Merchant sign-in" },
  { labId: "a01-admin-auth", app: "auth", method: "POST", path: "/admin/session", appLabel: "Meridian Admin Console", featureLabel: "Admin session verification" },
  { labId: "a02-role-based-auth", app: "auth", method: "POST", path: "/account/authorize", appLabel: "Meridian Accounts", featureLabel: "Sign-in with role authorization" },
  { labId: "bc01-blind-char-extraction", app: "auth", method: "GET", path: "/auth/reset/verify", appLabel: "Meridian Accounts", featureLabel: "Password-reset verification step" },

  // ---------------- Account / preferences ----------------
  { labId: "b09-cookie-based", app: "account", method: "GET", path: "/settings/theme", appLabel: "Meridian Accounts", featureLabel: "Theme preference" },
  { labId: "lg01-language-cookie", app: "account", method: "GET", path: "/settings/language", appLabel: "Meridian Accounts", featureLabel: "Language preference" },
  { labId: "i02-http-header", app: "account", method: "GET", path: "/pricing/region", appLabel: "Meridian Retail", featureLabel: "Regional pricing service" },
  { labId: "ua01-user-agent-header", app: "account", method: "GET", path: "/support/compatibility", appLabel: "Meridian Support", featureLabel: "Browser compatibility checker" },
  { labId: "a08-content-blind", app: "account", method: "GET", path: "/account/loyalty-banner", appLabel: "Meridian Accounts", featureLabel: "Loyalty tier banner" },
  { labId: "e02-filtered-blind", app: "account", method: "GET", path: "/account/premium-check", appLabel: "Meridian Accounts", featureLabel: "Premium status check" },

  // ---------------- Multi-step workflows (second-order / chained) ----------------
  { labId: "a10-second-order-profile", app: "workflows", method: "POST", path: "/account/profile", appLabel: "Meridian Accounts", featureLabel: "Save profile bio", secondStep: { method: "GET", path: "/admin/directory", featureLabel: "Admin directory view" } },
  { labId: "e03-second-order-ticket", app: "workflows", method: "POST", path: "/support/tickets", appLabel: "Meridian Support", featureLabel: "Submit support ticket", secondStep: { method: "GET", path: "/support/tickets/related", featureLabel: "Related tickets view" } },
  { labId: "so01-address-order-lookup", app: "workflows", method: "POST", path: "/account/address", appLabel: "Meridian Accounts", featureLabel: "Update shipping address", secondStep: { method: "GET", path: "/orders/nearby", featureLabel: "Nearby orders lookup" } },
  { labId: "so02-preferred-name-dashboard", app: "workflows", method: "POST", path: "/account/preferred-name", appLabel: "Meridian Accounts", featureLabel: "Set preferred name", secondStep: { method: "GET", path: "/admin/dashboard", featureLabel: "Admin dashboard (sorted user list)" } },
  { labId: "p01-multi-step", app: "workflows", method: "POST", path: "/feedback", appLabel: "Meridian Retail", featureLabel: "Customer feedback form" },
  { labId: "p03-chain-scenario", app: "workflows", method: "POST", path: "/leaderboard/display-name", appLabel: "Meridian Community", featureLabel: "Set leaderboard display name", secondStep: { method: "GET", path: "/leaderboard/rank", featureLabel: "Rank check" } },

  // ---------------- Orders ----------------
  { labId: "a03-extract-user-data", app: "orders", method: "GET", path: "/orders/track", appLabel: "Meridian Retail", featureLabel: "Order tracking" },
  { labId: "a04-extract-db-info", app: "orders", method: "GET", path: "/orders/history", appLabel: "Meridian Retail", featureLabel: "Order history lookup" },
  { labId: "a05-enumerate-tables", app: "orders", method: "GET", path: "/orders/summary", appLabel: "Meridian Retail", featureLabel: "Order summary lookup" },
  { labId: "a06-enumerate-columns", app: "orders", method: "GET", path: "/orders/detail", appLabel: "Meridian Retail", featureLabel: "Order detail lookup" },
  { labId: "p02-bug-bounty-order", app: "orders", method: "GET", path: "/orders/lookup", appLabel: "Meridian Retail", featureLabel: "Order lookup by tracking code" },

  // ---------------- Reports / internal ----------------
  { labId: "rp01-reporting-feature", app: "reports", method: "GET", path: "/reports/revenue", appLabel: "Meridian Reporting", featureLabel: "Revenue-by-category report" },
  { labId: "a07-error-extraction", app: "reports", method: "GET", path: "/reports/table-summary", appLabel: "Meridian Reporting", featureLabel: "Internal table summary tool" },
  { labId: "e01-time-blind", app: "reports", method: "GET", path: "/system/ping", appLabel: "Meridian Platform Status", featureLabel: "Service health check" },

  // ---------------- API (JSON, no browser UI needed) ----------------
  { labId: "e04-api-search", app: "api", method: "POST", path: "/api/v1/products/search", appLabel: "Meridian API", featureLabel: "Product search API" },
  { labId: "bl01-bulk-lookup", app: "api", method: "POST", path: "/api/v1/products/bulk", appLabel: "Meridian API", featureLabel: "Bulk product lookup API" },
  { labId: "de01-double-encoding", app: "api", method: "POST", path: "/api/v1/search/legacy", appLabel: "Meridian API", featureLabel: "Legacy-encoded search API" },
  { labId: "p05-normalization-bypass", app: "api", method: "POST", path: "/search/filtered", appLabel: "Meridian Retail", featureLabel: "Filtered search" },
  { labId: "p04-blackbox-api", app: "api", method: "POST", path: "/api/v1/customers/verify", appLabel: "Meridian API", featureLabel: "Customer verification API" },
];

export const targetRouteById: Record<string, TargetRouteEntry> = Object.fromEntries(
  targetRoutes.map((r) => [r.labId, r])
);
