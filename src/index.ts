import dotenv from "dotenv";
import { initializeDatabase } from "./config/database";
import { OCPPServer } from "./services/ocpp/OCPPServer";
import { logger } from "./utils/logger";
import { createAPIServer } from "./api/server";

dotenv.config();

async function startServer() {
  try {
    await initializeDatabase();

    const ocppPort = parseInt(process.env.OCPP_PORT || "8080");
    const ocppServer = new OCPPServer(ocppPort);

    const apiPort = parseInt(process.env.API_PORT || "3000");
    createAPIServer(apiPort);

    logger.info(`🚀 OCPP Backend Server started successfully`);
    logger.info(`📡 WebSocket listening on port ${ocppPort}`);
    logger.info(`🌐 REST API listening on port ${apiPort}`);
    logger.info(
      `🔌 Charge points can connect to: ws://localhost:${ocppPort}/ocpp/{chargePointId}`
    );
  } catch (error) {
    logger.error("Failed to start server:", error);
    process.exit(1);
  }
}

startServer();
