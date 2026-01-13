import dotenv from "dotenv";
import { initializeDatabase } from "./config/database";
import { OCPPServer } from "./services/ocpp/OCPPServer";
import { logger } from "./utils/logger";

dotenv.config();

async function startServer() {
  try {
    await initializeDatabase();

    const port = parseInt(process.env.OCPP_PORT || "8080");
    const ocppServer = new OCPPServer(port);

    logger.info(`🚀 OCPP Backend Server started successfully`);
    logger.info(`📡 WebSocket listening on port ${port}`);
    logger.info(
      `🔌 Charge points can connect to: ws://localhost:${port}/ocpp/{chargePointId}`
    );
  } catch (error) {
    logger.error("Failed to start server:", error);
    process.exit(1);
  }
}

startServer();
