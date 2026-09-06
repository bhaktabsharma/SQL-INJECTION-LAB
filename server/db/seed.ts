import { randomBytes } from "node:crypto";
import { rawDb, getDbPath } from "./client";

/**
 * Creates every table the lab needs (safe app tables + intentionally
 * vulnerable lab tables) and seeds predictable starter data. Safe to call
 * on every `npm run dev` — all statements are idempotent.
 */
export function ensureDatabase() {
  createSafeTables();
  createVulnerableTables();
  migrateLabUsersColumns();
  seedIfEmpty();
  ensureInstallSalt();
  console.log(`[db] ready at ${getDbPath()}`);
}

/** Runs AFTER lab_users is guaranteed to exist (via createVulnerableTables). */
function migrateLabUsersColumns() {
  try {
    rawDb.exec("ALTER TABLE lab_users ADD COLUMN shipping_address TEXT");
    console.log("[db] migrated lab_users: added shipping_address");
  } catch {
    // Column already exists — nothing to do.
  }

  try {
    rawDb.exec("ALTER TABLE lab_users ADD COLUMN preferred_name TEXT");
    console.log("[db] migrated lab_users: added preferred_name");
  } catch {
    // Column already exists — nothing to do.
  }

  // On a migrated (pre-existing) database, profile_test_user may already
  // exist from before these columns did — backfill sensible defaults
  // without touching anything the learner may have already set. Harmless
  // no-op if the user doesn't exist yet (fresh install, seeded next).
  rawDb
    .prepare(
      "UPDATE lab_users SET shipping_address = COALESCE(shipping_address, ?), preferred_name = COALESCE(preferred_name, ?) WHERE username = 'profile_test_user'"
    )
    .run("123 Main St, Springfield", "Test User");
}

function createSafeTables() {
  rawDb.exec(`
    CREATE TABLE IF NOT EXISTS install_meta (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      salt TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS lab_progress (
      lab_id TEXT PRIMARY KEY,
      completed INTEGER NOT NULL DEFAULT 0,
      attempts INTEGER NOT NULL DEFAULT 0,
      hints_used INTEGER NOT NULL DEFAULT 0,
      xp_earned INTEGER NOT NULL DEFAULT 0,
      completed_at TEXT,
      exploit_confirmed INTEGER NOT NULL DEFAULT 0
    );
  `);

  // Migration for databases created before exploit_confirmed existed —
  // ALTER TABLE ADD COLUMN is skipped if the column is already there.
  try {
    rawDb.exec("ALTER TABLE lab_progress ADD COLUMN exploit_confirmed INTEGER NOT NULL DEFAULT 0");
    console.log("[db] migrated lab_progress: added exploit_confirmed");
  } catch {
    // Column already exists — nothing to do.
  }
}

function createVulnerableTables() {
  // These tables back the deliberately vulnerable lab endpoints.
  // Passwords are stored in plaintext on purpose — this is a local,
  // offline training lab, not a real account system.
  rawDb.exec(`
    CREATE TABLE IF NOT EXISTS lab_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL,
      password TEXT NOT NULL,
      email TEXT,
      role TEXT NOT NULL DEFAULT 'user',
      bio TEXT,
      shipping_address TEXT,
      preferred_name TEXT
    );

    CREATE TABLE IF NOT EXISTS lab_categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS lab_products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      category_id INTEGER NOT NULL,
      price REAL NOT NULL,
      is_hidden INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS lab_theme_settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      theme_name TEXT NOT NULL,
      accent_color TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS lab_pricing_tiers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tier_name TEXT NOT NULL,
      discount_pct INTEGER NOT NULL,
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS lab_referrals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL,
      owner_username TEXT NOT NULL,
      uses_remaining INTEGER NOT NULL,
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS lab_region_pricing (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      region_code TEXT NOT NULL,
      region_name TEXT NOT NULL,
      multiplier REAL NOT NULL,
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS lab_admin_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_token TEXT NOT NULL,
      username TEXT NOT NULL,
      role TEXT NOT NULL,
      expires_valid INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS lab_role_permissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      role_name TEXT NOT NULL,
      access_level INTEGER NOT NULL,
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS lab_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      item_summary TEXT NOT NULL,
      tracking_code TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS lab_internal_audit (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS lab_support_tickets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL,
      subject TEXT NOT NULL,
      resolved INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS lab_feedback (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      message TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS lab_pro_vault (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      label TEXT NOT NULL,
      secret_value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS lab_leaderboard (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL,
      display_name TEXT NOT NULL,
      score INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS lab_translations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lang_code TEXT NOT NULL,
      lang_name TEXT NOT NULL,
      welcome_text TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS lab_browser_support (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_agent_pattern TEXT NOT NULL,
      browser_name TEXT NOT NULL
    );
  `);
}

function seedIfEmpty() {
  const userCount = rawDb.prepare("SELECT COUNT(*) as c FROM lab_users").get() as { c: number };
  if (userCount.c > 0) return; // already seeded

  const insertUser = rawDb.prepare(
    "INSERT INTO lab_users (username, password, email, role, bio) VALUES (?, ?, ?, ?, ?)"
  );
  insertUser.run("admin", "S3cur3Adm1n!2024", "admin@sqlilab.local", "admin", "System administrator account.");
  insertUser.run("alice", "alice123", "alice@sqlilab.local", "user", "Loves gardening and open-source software.");
  insertUser.run("bob", "bobpassword", "bob@sqlilab.local", "user", "Product manager, coffee enthusiast.");
  insertUser.run("carol", "carol_secure99", "carol@sqlilab.local", "user", "Security researcher in training.");
  // Merchant portal account, used by the I05 multi-parameter login lab.
  insertUser.run("merchant_portal", "M3rch@ntP0rtal!", "merchant@sqlilab.local", "merchant", "Storefront merchant account.");
  // Dedicated account for the second-order profile lab — its bio is
  // editable through that lab's "Save profile" action.
  insertUser.run("profile_test_user", "TestUser123!", "profiletest@sqlilab.local", "user", "Just here to test things out!");
  rawDb
    .prepare("UPDATE lab_users SET shipping_address = ?, preferred_name = ? WHERE username = 'profile_test_user'")
    .run("123 Main St, Springfield", "Test User");

  const insertCategory = rawDb.prepare("INSERT INTO lab_categories (name) VALUES (?)");
  const categories = ["Electronics", "Books", "Home & Garden", "Toys"];
  categories.forEach((c) => insertCategory.run(c));

  const insertProduct = rawDb.prepare(
    "INSERT INTO lab_products (name, description, category_id, price) VALUES (?, ?, ?, ?)"
  );
  insertProduct.run("Wireless Headphones", "Noise-cancelling over-ear headphones.", 1, 89.99);
  insertProduct.run("Mechanical Keyboard", "Tactile switches, RGB backlight.", 1, 129.5);
  insertProduct.run("The Pragmatic Programmer", "Classic software craftsmanship book.", 2, 34.99);
  insertProduct.run("Clean Code", "A handbook of agile software craftsmanship.", 2, 29.99);
  insertProduct.run("Garden Trowel Set", "Stainless steel 3-piece set.", 3, 19.99);
  insertProduct.run("Building Blocks Set", "500-piece creative building set.", 4, 24.99);
  // Hidden/discontinued product — never shown by any legitimate query path.
  rawDb
    .prepare("INSERT INTO lab_products (name, description, category_id, price, is_hidden) VALUES (?, ?, ?, ?, 1)")
    .run("Employee Discount Voucher", "Internal use only — not for public sale.", 1, 0);

  const insertTheme = rawDb.prepare("INSERT INTO lab_theme_settings (theme_name, accent_color) VALUES (?, ?)");
  insertTheme.run("light", "#f4f1ea");
  insertTheme.run("dark", "#0d1420");
  insertTheme.run("system", "#5b8def");
  // Hidden internal theme — never selectable through the legitimate UI.
  insertTheme.run("admin-preview", "#b17ce0");

  const insertTier = rawDb.prepare(
    "INSERT INTO lab_pricing_tiers (tier_name, discount_pct, active) VALUES (?, ?, ?)"
  );
  insertTier.run("standard", 0, 1);
  insertTier.run("member", 10, 1);
  insertTier.run("vip", 20, 1);
  // Hidden, inactive tier — legitimate queries always filter active = 1.
  insertTier.run("internal-flag-tier", 99, 0);

  const insertReferral = rawDb.prepare(
    "INSERT INTO lab_referrals (code, owner_username, uses_remaining, active) VALUES (?, ?, ?, ?)"
  );
  insertReferral.run("SAVE10", "alice", 5, 1);
  insertReferral.run("WELCOME5", "bob", 10, 1);
  insertReferral.run("SUMMER20", "carol", 3, 1);
  // Hidden staff code — inactive, never returned by any legitimate lookup.
  insertReferral.run("STAFF-UNLIMITED", "admin", 9999, 0);

  const insertRegion = rawDb.prepare(
    "INSERT INTO lab_region_pricing (region_code, region_name, multiplier, active) VALUES (?, ?, ?, ?)"
  );
  insertRegion.run("US", "United States", 1.0, 1);
  insertRegion.run("EU", "Europe", 1.1, 1);
  insertRegion.run("APAC", "Asia-Pacific", 0.95, 1);
  // Hidden internal QA region — inactive, never selectable through the real UI.
  insertRegion.run("INTERNAL-TEST", "Internal QA", 0.0, 0);

  // A01: no real admin session tokens are ever seeded — there's nothing
  // legitimate to find here, only something to forge via UNION.
  const insertSession = rawDb.prepare(
    "INSERT INTO lab_admin_sessions (session_token, username, role, expires_valid) VALUES (?, ?, ?, ?)"
  );
  insertSession.run("sess_alice_a1b2c3", "alice", "user", 1);
  insertSession.run("sess_bob_d4e5f6", "bob", "user", 1);

  const insertRolePerm = rawDb.prepare(
    "INSERT INTO lab_role_permissions (role_name, access_level, active) VALUES (?, ?, ?)"
  );
  insertRolePerm.run("user", 1, 1);
  insertRolePerm.run("merchant", 5, 1);
  insertRolePerm.run("admin", 10, 1);
  // Hidden escalation target — inactive, never assignable through any
  // legitimate flow.
  insertRolePerm.run("superadmin", 999, 0);

  const insertOrder = rawDb.prepare(
    "INSERT INTO lab_orders (user_id, item_summary, tracking_code) VALUES (?, ?, ?)"
  );
  insertOrder.run(2, "Wireless Headphones x1", "TRK-88213");
  insertOrder.run(2, "Mechanical Keyboard x1", "TRK-90441");
  insertOrder.run(3, "Clean Code (Book) x2", "TRK-11029");
  insertOrder.run(4, "Garden Trowel Set x1", "TRK-55510");

  // A07: a table with no visible feature anywhere in the app — the only
  // way to even confirm it exists is through the error-oracle lab.
  const insertAudit = rawDb.prepare("INSERT INTO lab_internal_audit (event, created_at) VALUES (?, ?)");
  insertAudit.run("system_boot", new Date().toISOString());
  insertAudit.run("nightly_backup", new Date().toISOString());

  const insertTicket = rawDb.prepare(
    "INSERT INTO lab_support_tickets (username, subject, resolved) VALUES (?, ?, ?)"
  );
  // id=1 — the editable test ticket used by the second-order lab.
  insertTicket.run("support_test_user", "Question about my recent order", 0);
  insertTicket.run("alice", "Refund request for damaged item", 1);
  insertTicket.run("bob", "Shipping address change", 1);

  const insertFeedback = rawDb.prepare("INSERT INTO lab_feedback (name, email, message) VALUES (?, ?, ?)");
  insertFeedback.run("Jordan T.", "jordan@example.com", "Love the new checkout flow!");
  insertFeedback.run("Sam R.", "sam@example.com", "Shipping was a bit slow this time.");

  // P01: a genuinely undiscoverable-by-browsing table — only reachable
  // through actual schema enumeration, holding a marker (not the flag
  // itself) that proves the investigation reached it.
  rawDb
    .prepare("INSERT INTO lab_pro_vault (label, secret_value) VALUES (?, ?)")
    .run("pro_challenge_marker", "VAULT-9f2b-VERIFIED");

  const insertLeaderboard = rawDb.prepare(
    "INSERT INTO lab_leaderboard (username, display_name, score) VALUES (?, ?, ?)"
  );
  insertLeaderboard.run("alice", "Alice", 4200);
  insertLeaderboard.run("bob", "Bob", 3100);
  insertLeaderboard.run("carol", "Carol", 2800);
  // id=4 — the editable test entry used by the P03 chained lab.
  insertLeaderboard.run("pro_test_user", "TestUser", 500);

  const insertTranslation = rawDb.prepare(
    "INSERT INTO lab_translations (lang_code, lang_name, welcome_text) VALUES (?, ?, ?)"
  );
  insertTranslation.run("en", "English", "Welcome to SQLi Lab!");
  insertTranslation.run("es", "Español", "¡Bienvenido a SQLi Lab!");
  insertTranslation.run("fr", "Français", "Bienvenue sur SQLi Lab !");

  const insertBrowser = rawDb.prepare(
    "INSERT INTO lab_browser_support (user_agent_pattern, browser_name) VALUES (?, ?)"
  );
  insertBrowser.run("Chrome", "Chrome (fully supported)");
  insertBrowser.run("Firefox", "Firefox (fully supported)");
  insertBrowser.run("Safari", "Safari (fully supported)");

  console.log("[db] seeded starter data");
}

function ensureInstallSalt() {
  const existing = rawDb.prepare("SELECT salt FROM install_meta LIMIT 1").get() as
    | { salt: string }
    | undefined;
  if (existing) return;

  const salt = randomBytes(24).toString("hex");
  rawDb
    .prepare("INSERT INTO install_meta (salt, created_at) VALUES (?, ?)")
    .run(salt, new Date().toISOString());
  console.log("[db] generated per-install flag salt");
}

// Allow `npm run db:reset -- --force` to wipe and reseed manually.
if (process.argv.includes("--force")) {
  rawDb.exec(`
    DROP TABLE IF EXISTS lab_users;
    DROP TABLE IF EXISTS lab_categories;
    DROP TABLE IF EXISTS lab_products;
    DROP TABLE IF EXISTS lab_theme_settings;
    DROP TABLE IF EXISTS lab_pricing_tiers;
    DROP TABLE IF EXISTS lab_referrals;
    DROP TABLE IF EXISTS lab_region_pricing;
    DROP TABLE IF EXISTS lab_admin_sessions;
    DROP TABLE IF EXISTS lab_role_permissions;
    DROP TABLE IF EXISTS lab_orders;
    DROP TABLE IF EXISTS lab_internal_audit;
    DROP TABLE IF EXISTS lab_support_tickets;
    DROP TABLE IF EXISTS lab_feedback;
    DROP TABLE IF EXISTS lab_pro_vault;
    DROP TABLE IF EXISTS lab_leaderboard;
    DROP TABLE IF EXISTS lab_translations;
    DROP TABLE IF EXISTS lab_browser_support;
    DROP TABLE IF EXISTS lab_progress;
  `);
  ensureDatabase();
  console.log("[db] force reset complete");
}
