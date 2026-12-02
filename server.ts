import express from "express";
import cors from "cors";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { initSeed } from "./server/seed.ts";
import { apiRouter } from "./server/routes.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: "25mb" }));
  app.use(express.urlencoded({ extended: true, limit: "25mb" }));

  // Fast health check endpoint for Cloud Run & Shared App startup probes
  app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  // Seed in-memory database safely
  try {
    initSeed();
  } catch (err) {
    console.error("Warning: initSeed encountered an issue:", err);
  }

  // Mount API routes
  app.use("/api", apiRouter);

  const PORT = Number(process.env.PORT) || 3001;
  const distPath = fs.existsSync(path.join(__dirname, "dist", "index.html"))
    ? path.join(__dirname, "dist")
    : path.join(process.cwd(), "dist");
  const distIndex = path.join(distPath, "index.html");
  const hasBuiltDist = fs.existsSync(distIndex);

  if (hasBuiltDist) {
    app.use(
      express.static(distPath, {
        index: false,
        maxAge: "1h",
      })
    );
    app.get("*", (_req, res) => {
      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
      res.sendFile(distIndex);
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(
      `JKEE EPC ERP Server running on http://0.0.0.0:${PORT} (mode: ${hasBuiltDist ? "static-dist" : "vite-middleware"
      })`
    );
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
