import express from "express";
import cookieParser from "cookie-parser";
import { ensureDatabase } from "./db/seed";
import labsRouter from "./routes/labs";
import progressRouter from "./routes/progress";
import storefrontRouter from "./target-app/storefront";
import authTargetRouter from "./target-app/auth";
import accountTargetRouter from "./target-app/account";
import workflowsTargetRouter from "./target-app/workflows";
import ordersTargetRouter from "./target-app/orders";
import reportsTargetRouter from "./target-app/reports";
import apiTargetRouter from "./target-app/api";

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "127.0.0.1";

async function start() {
  ensureDatabase();

  const app = express();
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  app.use("/api/labs", labsRouter);
  app.use("/api/progress", progressRouter);

  // TARGET APPLICATIONS — the real, believable app surface every lab is
  // actually tested against (real HTML pages / real JSON APIs, ordinary
  // HTTP, cookies and headers included). Mounted before the SPA
  // catch-all so these routes are never swallowed by it. This is the
  // primary workflow; `/api/labs/:id/interact` above remains only as an
  // internal/legacy fallback for the in-page quick tester.
  app.use(apiTargetRouter);
  app.use(ordersTargetRouter);
  app.use(reportsTargetRouter);
  app.use(workflowsTargetRouter);
  app.use(authTargetRouter);
  app.use(accountTargetRouter);
  app.use(storefrontRouter);

  const isProd = process.env.NODE_ENV === "production";

  if (isProd) {
    const path = await import("node:path");
    const distDir = path.join(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, HOST, () => {
    console.log(`\n  SQL Injection Lab running → http://${HOST}:${PORT}\n`);
  });
}

start().catch((err) => {
  console.error("Failed to start lab server:", err);
  process.exit(1);
});
