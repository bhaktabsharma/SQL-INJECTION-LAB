import type { CatalogEntry, LabDefinition } from "./types";
import { b01BasicString } from "./fundamentals/b01-basic-string";
import { b02BasicNumeric } from "./fundamentals/b02-basic-numeric";
import { b03GetParameter } from "./fundamentals/b03-get-parameter";
import { b04PostParameter } from "./fundamentals/b04-post-parameter";
import { b05LoginForm } from "./auth/b05-login-form";
import { b06SearchParameter } from "./fundamentals/b06-search-parameter";
import { b07ProductId } from "./fundamentals/b07-product-id";
import { b08CategoryParameter } from "./fundamentals/b08-category-parameter";
import { b09CookieBased } from "./fundamentals/b09-cookie-based";
import { b10HiddenParameter } from "./fundamentals/b10-hidden-parameter";
import { i01UrlParameter } from "./fundamentals/i01-url-parameter";
import { i02HttpHeader } from "./fundamentals/i02-http-header";
import { i03UsernameOnly } from "./auth/i03-username-only";
import { i04PasswordField } from "./auth/i04-password-field";
import { i05MultiParameterLogin } from "./auth/i05-multi-parameter-login";
import { i06ColumnCount } from "./union/i06-column-count";
import { i07DisplayableColumn } from "./union/i07-displayable-column";
import { i08BasicUnion } from "./union/i08-basic-union";
import { i09ErrorDiscovery } from "./error-based/i09-error-discovery";
import { i10BooleanBlind } from "./blind/i10-boolean-blind";
import { a01AdminAuth } from "./auth/a01-admin-auth";
import { a02RoleBasedAuth } from "./auth/a02-role-based-auth";
import { a03ExtractUserData } from "./union/a03-extract-user-data";
import { a04ExtractDbInfo } from "./union/a04-extract-db-info";
import { a05EnumerateTables } from "./union/a05-enumerate-tables";
import { a06EnumerateColumns } from "./union/a06-enumerate-columns";
import { a07ErrorExtraction } from "./error-based/a07-error-extraction";
import { a08ContentBlind } from "./blind/a08-content-blind";
import { a09LengthBlind } from "./blind/a09-length-blind";
import { a10SecondOrderProfile } from "./second-order/a10-second-order-profile";
import { e01TimeBlind } from "./blind/e01-time-blind";
import { e02FilteredBlind } from "./blind/e02-filtered-blind";
import { e03SecondOrderTicket } from "./second-order/e03-second-order-ticket";
import { e04ApiSearch } from "./api/e04-api-search";
import { e05UnionFilterBypass } from "./union/e05-union-filter-bypass";
import { p01MultiStepInvestigation } from "./real-world/p01-multi-step";
import { p02BugBountyOrder } from "./real-world/p02-bug-bounty-order";
import { p03ChainScenario } from "./real-world/p03-chain-scenario";
import { p04BlackboxApi } from "./api/p04-blackbox-api";
import { p05NormalizationBypass } from "./filter-bypass/p05-normalization-bypass";
import { ob01OrderByBlind } from "./blind/ob01-order-by-blind";
import { lo01LimitOffset } from "./blind/lo01-limit-offset";
import { dc01DynamicColumn } from "./union/dc01-dynamic-column";
import { rp01ReportingFeature } from "./union/rp01-reporting-feature";
import { cq01ComplexQuery } from "./union/cq01-complex-query";
import { bc01BlindCharExtraction } from "./blind/bc01-blind-char-extraction";
import { so01AddressOrderLookup } from "./second-order/so01-address-order-lookup";
import { so02PreferredNameDashboard } from "./second-order/so02-preferred-name-dashboard";
import { lg01LanguageCookie } from "./fundamentals/lg01-language-cookie";
import { ua01UserAgentHeader } from "./fundamentals/ua01-user-agent-header";
import { de01DoubleEncoding } from "./filter-bypass/de01-double-encoding";
import { cs01CaseSensitivityBypass } from "./filter-bypass/cs01-case-sensitivity-bypass";
import { bl01BulkLookup } from "./api/bl01-bulk-lookup";

/**
 * IMPLEMENTED LABS
 * All 53 currently implemented labs are registered here. See
 * /mnt/user-data/outputs/sqli-lab-plan.md for the original phase order
 * this was built in.
 */
export const implementedLabs: Record<string, LabDefinition> = {
  [b01BasicString.id]: b01BasicString,
  [b02BasicNumeric.id]: b02BasicNumeric,
  [b03GetParameter.id]: b03GetParameter,
  [b04PostParameter.id]: b04PostParameter,
  [b05LoginForm.id]: b05LoginForm,
  [b06SearchParameter.id]: b06SearchParameter,
  [b07ProductId.id]: b07ProductId,
  [b08CategoryParameter.id]: b08CategoryParameter,
  [b09CookieBased.id]: b09CookieBased,
  [b10HiddenParameter.id]: b10HiddenParameter,
  [i01UrlParameter.id]: i01UrlParameter,
  [i02HttpHeader.id]: i02HttpHeader,
  [i03UsernameOnly.id]: i03UsernameOnly,
  [i04PasswordField.id]: i04PasswordField,
  [i05MultiParameterLogin.id]: i05MultiParameterLogin,
  [i06ColumnCount.id]: i06ColumnCount,
  [i07DisplayableColumn.id]: i07DisplayableColumn,
  [i08BasicUnion.id]: i08BasicUnion,
  [i09ErrorDiscovery.id]: i09ErrorDiscovery,
  [i10BooleanBlind.id]: i10BooleanBlind,
  [a01AdminAuth.id]: a01AdminAuth,
  [a02RoleBasedAuth.id]: a02RoleBasedAuth,
  [a03ExtractUserData.id]: a03ExtractUserData,
  [a04ExtractDbInfo.id]: a04ExtractDbInfo,
  [a05EnumerateTables.id]: a05EnumerateTables,
  [a06EnumerateColumns.id]: a06EnumerateColumns,
  [a07ErrorExtraction.id]: a07ErrorExtraction,
  [a08ContentBlind.id]: a08ContentBlind,
  [a09LengthBlind.id]: a09LengthBlind,
  [a10SecondOrderProfile.id]: a10SecondOrderProfile,
  [e01TimeBlind.id]: e01TimeBlind,
  [e02FilteredBlind.id]: e02FilteredBlind,
  [e03SecondOrderTicket.id]: e03SecondOrderTicket,
  [e04ApiSearch.id]: e04ApiSearch,
  [e05UnionFilterBypass.id]: e05UnionFilterBypass,
  [p01MultiStepInvestigation.id]: p01MultiStepInvestigation,
  [p02BugBountyOrder.id]: p02BugBountyOrder,
  [p03ChainScenario.id]: p03ChainScenario,
  [p04BlackboxApi.id]: p04BlackboxApi,
  [p05NormalizationBypass.id]: p05NormalizationBypass,
  [ob01OrderByBlind.id]: ob01OrderByBlind,
  [lo01LimitOffset.id]: lo01LimitOffset,
  [dc01DynamicColumn.id]: dc01DynamicColumn,
  [rp01ReportingFeature.id]: rp01ReportingFeature,
  [cq01ComplexQuery.id]: cq01ComplexQuery,
  [bc01BlindCharExtraction.id]: bc01BlindCharExtraction,
  [so01AddressOrderLookup.id]: so01AddressOrderLookup,
  [so02PreferredNameDashboard.id]: so02PreferredNameDashboard,
  [lg01LanguageCookie.id]: lg01LanguageCookie,
  [ua01UserAgentHeader.id]: ua01UserAgentHeader,
  [de01DoubleEncoding.id]: de01DoubleEncoding,
  [cs01CaseSensitivityBypass.id]: cs01CaseSensitivityBypass,
  [bl01BulkLookup.id]: bl01BulkLookup,
};

/**
 * FULL MASTER MATRIX (53 labs — expandable; see README for how to add more)
 * Mirrors the approved challenge matrix. `status` is derived automatically
 * from whether a real implementation exists in `implementedLabs` above.
 */
const catalogSeed: Omit<CatalogEntry, "status">[] = [
  // ---- Beginner ----
  { id: "b01-basic-string", title: "Basic String-Based SQL Injection", category: "Fundamentals", difficulty: "beginner", inputContext: "GET (?q=)", xp: 100 },
  { id: "b02-basic-numeric", title: "Basic Numeric SQL Injection", category: "Fundamentals", difficulty: "beginner", inputContext: "GET (?id=)", xp: 100 },
  { id: "b03-get-parameter", title: "GET Parameter SQL Injection", category: "Fundamentals", difficulty: "beginner", inputContext: "GET (?category=)", xp: 100 },
  { id: "b04-post-parameter", title: "POST Parameter SQL Injection", category: "Fundamentals", difficulty: "beginner", inputContext: "POST form", xp: 100 },
  { id: "b05-login-form", title: "Login Form SQL Injection", category: "Authentication SQL Injection", difficulty: "beginner", inputContext: "POST (username)", xp: 120 },
  { id: "b06-search-parameter", title: "Search Parameter SQL Injection", category: "Fundamentals", difficulty: "beginner", inputContext: "GET (?q=)", xp: 100 },
  { id: "b07-product-id", title: "Product ID SQL Injection", category: "Fundamentals", difficulty: "beginner", inputContext: "GET (?id=)", xp: 100 },
  { id: "b08-category-parameter", title: "Category Parameter SQL Injection", category: "Fundamentals", difficulty: "beginner", inputContext: "GET (?cat=)", xp: 100 },
  { id: "b09-cookie-based", title: "Cookie-Based SQL Injection", category: "Fundamentals", difficulty: "beginner", inputContext: "Cookie (theme)", xp: 120 },
  { id: "b10-hidden-parameter", title: "Hidden Parameter SQL Injection", category: "Fundamentals", difficulty: "beginner", inputContext: "Hidden form field (sort)", xp: 120 },

  // ---- Intermediate ----
  { id: "i01-url-parameter", title: "URL Parameter SQL Injection", category: "Fundamentals", difficulty: "intermediate", inputContext: "GET (?ref=)", xp: 150 },
  { id: "i02-http-header", title: "HTTP Header SQL Injection", category: "Fundamentals", difficulty: "intermediate", inputContext: "Header (X-Client-Region)", xp: 150 },
  { id: "i03-username-only", title: "Username-Only SQL Injection", category: "Authentication SQL Injection", difficulty: "intermediate", inputContext: "POST (username)", xp: 150 },
  { id: "i04-password-field", title: "Password-Field SQL Injection", category: "Authentication SQL Injection", difficulty: "intermediate", inputContext: "POST (password)", xp: 150 },
  { id: "i05-multi-parameter-login", title: "Multi-Parameter Login SQLi", category: "Authentication SQL Injection", difficulty: "intermediate", inputContext: "POST (username + password)", xp: 160 },
  { id: "i06-column-count", title: "Determining Number of Columns", category: "UNION SQL Injection", difficulty: "intermediate", inputContext: "GET (?id=)", xp: 150 },
  { id: "i07-displayable-column", title: "Finding a Displayable Column", category: "UNION SQL Injection", difficulty: "intermediate", inputContext: "GET (?id=)", xp: 150 },
  { id: "i08-basic-union", title: "Basic UNION Extraction", category: "UNION SQL Injection", difficulty: "intermediate", inputContext: "GET (?id=)", xp: 170 },
  { id: "i09-error-discovery", title: "Basic Database Error Discovery", category: "Error-Based SQL Injection", difficulty: "intermediate", inputContext: "GET (?id=)", xp: 150 },
  { id: "i10-boolean-blind", title: "Boolean-Based Blind SQLi", category: "Blind SQL Injection", difficulty: "intermediate", inputContext: "GET (?id=)", xp: 170 },

  // ---- Advanced ----
  { id: "a01-admin-auth", title: "Admin Authentication SQLi", category: "Authentication SQL Injection", difficulty: "advanced", inputContext: "POST", xp: 220 },
  { id: "a02-role-based-auth", title: "Role-Based Authentication SQLi", category: "Authentication SQL Injection", difficulty: "advanced", inputContext: "POST", xp: 220 },
  { id: "a03-extract-user-data", title: "Extracting User Data (UNION)", category: "UNION SQL Injection", difficulty: "advanced", inputContext: "GET", xp: 220 },
  { id: "a04-extract-db-info", title: "Extracting Database Information", category: "UNION SQL Injection", difficulty: "advanced", inputContext: "GET", xp: 230 },
  { id: "a05-enumerate-tables", title: "Enumerating Tables", category: "UNION SQL Injection", difficulty: "advanced", inputContext: "GET", xp: 230 },
  { id: "a06-enumerate-columns", title: "Enumerating Columns", category: "UNION SQL Injection", difficulty: "advanced", inputContext: "GET", xp: 230 },
  { id: "a07-error-extraction", title: "Error Message Extraction", category: "Error-Based SQL Injection", difficulty: "advanced", inputContext: "GET", xp: 230 },
  { id: "a08-content-blind", title: "Content-Based Blind SQLi", category: "Blind SQL Injection", difficulty: "advanced", inputContext: "GET", xp: 240 },
  { id: "a09-length-blind", title: "Response Length Blind SQLi", category: "Blind SQL Injection", difficulty: "advanced", inputContext: "GET", xp: 240 },
  { id: "a10-second-order-profile", title: "Second-Order: User Profile", category: "Second-Order SQL Injection", difficulty: "advanced", inputContext: "Stored (profile bio)", xp: 260 },

  // ---- Expert ----
  { id: "e01-time-blind", title: "Time-Based Blind SQLi", category: "Blind SQL Injection", difficulty: "expert", inputContext: "GET", xp: 320 },
  { id: "e02-filtered-blind", title: "Filtered Blind SQLi", category: "Filter Bypass", difficulty: "expert", inputContext: "GET", xp: 340 },
  { id: "e03-second-order-ticket", title: "Second-Order: Support Ticket", category: "Second-Order SQL Injection", difficulty: "expert", inputContext: "Stored (ticket subject)", xp: 340 },
  { id: "e04-api-search", title: "API Search SQLi", category: "HTTP/API SQL Injection", difficulty: "expert", inputContext: "JSON body", xp: 320 },
  { id: "e05-union-filter-bypass", title: "UNION with Filter Bypass", category: "Filter Bypass", difficulty: "expert", inputContext: "GET", xp: 340 },

  // ---- Pro ----
  { id: "p01-multi-step", title: "Multi-Step Investigation", category: "Real-World Scenarios", difficulty: "pro", inputContext: "Multiple", xp: 450 },
  { id: "p02-bug-bounty-order", title: "Bug-Bounty Style Order Lookup", category: "Real-World Scenarios", difficulty: "pro", inputContext: "GET + filter", xp: 450 },
  { id: "p03-chain-scenario", title: "SQLi Chain Scenario", category: "Real-World Scenarios", difficulty: "pro", inputContext: "Stored + GET", xp: 480 },
  { id: "p04-blackbox-api", title: "Black-Box API SQLi", category: "HTTP/API SQL Injection", difficulty: "pro", inputContext: "JSON body", xp: 480 },
  { id: "p05-normalization-bypass", title: "Input Normalization Bypass", category: "Filter Bypass", difficulty: "pro", inputContext: "POST", xp: 480 },

  // ---- New expansion labs ----
  { id: "ob01-order-by-blind", title: "ORDER BY Blind SQL Injection", category: "Blind SQL Injection", difficulty: "advanced", inputContext: "GET (?sort=)", xp: 240 },
  { id: "lo01-limit-offset", title: "LIMIT/OFFSET SQL Injection", category: "Blind SQL Injection", difficulty: "advanced", inputContext: "GET (?offset=)", xp: 240 },
  { id: "dc01-dynamic-column", title: "Dynamic Column SQL Injection", category: "Advanced SQL Injection", difficulty: "advanced", inputContext: "GET (?highlight=)", xp: 220 },
  { id: "rp01-reporting-feature", title: "SQLi in Reporting Features", category: "Advanced SQL Injection", difficulty: "advanced", inputContext: "GET (?category=)", xp: 230 },
  { id: "cq01-complex-query", title: "Complex Query SQL Injection", category: "Advanced SQL Injection", difficulty: "advanced", inputContext: "GET (?catId=)", xp: 260 },
  { id: "bc01-blind-char-extraction", title: "Blind Character Extraction", category: "Blind SQL Injection", difficulty: "expert", inputContext: "GET (?position=&char=)", xp: 320 },
  { id: "so01-address-order-lookup", title: "Second-Order: Address Update", category: "Second-Order SQL Injection", difficulty: "advanced", inputContext: "Stored (address)", xp: 260 },
  { id: "so02-preferred-name-dashboard", title: "Second-Order: Preferred Name → Admin Dashboard", category: "Second-Order SQL Injection", difficulty: "expert", inputContext: "Stored (preferred name)", xp: 340 },
  { id: "lg01-language-cookie", title: "Cookie-Based SQLi: Language Selection", category: "Fundamentals", difficulty: "intermediate", inputContext: "Cookie (lang)", xp: 170 },
  { id: "ua01-user-agent-header", title: "HTTP Header SQLi: Browser Override", category: "Fundamentals", difficulty: "intermediate", inputContext: "Header (X-Browser-Override)", xp: 170 },
  { id: "de01-double-encoding", title: "Double URL-Encoding Bypass", category: "Filter Bypass", difficulty: "pro", inputContext: "GET (?q=) + filter", xp: 480 },
  { id: "cs01-case-sensitivity-bypass", title: "Case-Sensitivity Filter Bypass", category: "Filter Bypass", difficulty: "intermediate", inputContext: "GET (?id=) + filter", xp: 150 },
  { id: "bl01-bulk-lookup", title: "API Bulk Lookup SQL Injection", category: "HTTP/API SQL Injection", difficulty: "expert", inputContext: "JSON body (ids array)", xp: 320 },
];

export const labCatalog: CatalogEntry[] = catalogSeed.map((entry) => ({
  ...entry,
  status: implementedLabs[entry.id] ? "available" : "planned",
}));

export function getLab(id: string): LabDefinition | undefined {
  return implementedLabs[id];
}

export function getCatalogEntry(id: string): CatalogEntry | undefined {
  return labCatalog.find((c) => c.id === id);
}
