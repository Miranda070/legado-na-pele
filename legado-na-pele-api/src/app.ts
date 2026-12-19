import cors from "cors";
import express from "express";
import helmet from "helmet";
import { config } from "./config";
import { errorHandler, notFound } from "./middleware/error";
import authRoutes from "./routes/auth";
import portfolioRoutes from "./routes/portfolio";
import quotesRoutes from "./routes/quotes";

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  if (config.trustProxy) app.set("trust proxy", config.trustProxy);

  // crossOriginResourcePolicy "cross-origin": o frontend (outro domínio/porta) precisa carregar as imagens.
  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));

  app.use(
    cors({
      origin(origin, cb) {
        // sem Origin = curl/Postman/server-to-server
        if (!origin || config.corsOrigins.includes(origin)) return cb(null, true);
        cb(null, false);
      },
    })
  );

  app.use(express.json({ limit: "50kb" }));

  // Imagens enviadas. Nomes são UUIDs (não dá para adivinhar), então cache longo é seguro.
  app.use(
    "/uploads",
    express.static(config.uploadRoot, { maxAge: "30d", immutable: true, index: false, dotfiles: "deny" })
  );

  app.get("/api/health", (_req, res) => res.json({ ok: true }));
  app.use("/api/auth", authRoutes);
  app.use("/api/portfolio", portfolioRoutes);
  app.use("/api/quotes", quotesRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
