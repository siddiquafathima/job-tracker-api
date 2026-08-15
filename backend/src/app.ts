import express, { Express } from "express";
import cors from "cors";
import swaggerUi from "swagger-ui-express";
import { swaggerSpec } from "./swagger";
import authRoutes from "./routes/authRoutes";
import applicationRoutes from "./routes/applicationRoutes";

/**
 * App is built via a factory function (not instantiated at import time)
 * so tests can create a fresh instance without needing a running server —
 * this is what lets Supertest hit the app directly in-process.
 */
export function createApp(): Express {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  app.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

  app.use("/api/auth", authRoutes);
  app.use("/api/applications", applicationRoutes);

  return app;
}
