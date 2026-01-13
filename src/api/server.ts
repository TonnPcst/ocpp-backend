import express from "express";
import cors from "cors";
import { logger } from "../utils/logger";
import routes from "./routes";

export function createAPIServer(port: number = 3000) {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.use((req, res, next) => {
    logger.info(`${req.method} ${req.path}`);
    next();
  });

  app.use("/api", routes);

  app.get("/health", (req, res) => {
    res.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      service: "OCPP Backend API",
    });
  });

  app.use(
    (
      err: any,
      req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      logger.error("API Error:", err);
      res.status(500).json({
        success: false,
        error: err.message || "Internal server error",
      });
    }
  );

  app.listen(port, () => {
    logger.info(`🌐 REST API server started on port ${port}`);
    logger.info(`📊 API Documentation: http://localhost:${port}/api`);
  });

  return app;
}
