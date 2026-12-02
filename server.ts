import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import fs from "node:fs";
import path from "node:path";
import { createServer as createViteServer } from "vite";
import {
  askHadithFollowup,
  formatApiError,
  verifyHadithQuery,
} from "./lib/hadithService.ts";

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.post("/api/verify", async (req: Request, res: Response) => {
    try {
      const body = req.body as { query?: unknown };
      const payload = await verifyHadithQuery(body.query);
      res.json(payload);
    } catch (err) {
      const { statusCode, message } = formatApiError(err);
      res.status(statusCode).json({ error: message });
    }
  });

  app.post("/api/followup", async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        question?: unknown;
        contextSummary?: unknown;
        originalQuery?: unknown;
      };
      const payload = await askHadithFollowup(body);
      res.json(payload);
    } catch (err) {
      const { statusCode, message } = formatApiError(err);
      res.status(statusCode).json({ error: message });
    }
  });

  app.use("/api", (_req: Request, res: Response) => {
    res.status(404).json({ error: "API রুট খুঁজে পাওয়া যায়নি।" });
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("/{*splat}", (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, "index.html");
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send("Build artifacts not found.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Tahqiqul Hadith server listening on http://localhost:${PORT}`);
  });
}

startServer();
