import WebSocket, { WebSocketServer } from "ws";
import { MessageHandler } from "./MessageHandler";
import { logger } from "../../utils/logger";

export class OCPPServer {
  private wss: WebSocketServer;
  private messageHandler: MessageHandler;
  private clients: Map<string, WebSocket> = new Map();

  constructor(port: number) {
    this.wss = new WebSocketServer({ port });
    this.messageHandler = new MessageHandler();
    this.setupServer();
  }

  private setupServer() {
    this.wss.on("connection", (ws: WebSocket, req) => {
      const chargePointId = this.extractChargePointId(req.url || "");

      if (!chargePointId) {
        logger.error("Connection rejected: No charge point ID provided");
        ws.close(1008, "Charge Point ID required");
        return;
      }

      logger.info(`Charge point ${chargePointId} connected`);
      this.clients.set(chargePointId, ws);

      ws.on("message", async (data: Buffer) => {
        try {
          const message = JSON.parse(data.toString());
          logger.info(`Received from ${chargePointId}:`, message);

          const response = await this.messageHandler.handleMessage(
            chargePointId,
            message
          );

          if (response) {
            ws.send(JSON.stringify(response));
            logger.info(`Sent to ${chargePointId}:`, response);
          }
        } catch (error) {
          logger.error(
            `Error processing message from ${chargePointId}:`,
            error
          );
        }
      });

      ws.on("close", () => {
        logger.info(`Charge point ${chargePointId} disconnected`);
        this.clients.delete(chargePointId);
      });

      ws.on("error", (error) => {
        logger.error(`WebSocket error for ${chargePointId}:`, error);
      });
    });

    logger.info(`OCPP Server started on port ${this.wss.options.port}`);
  }

  private extractChargePointId(url: string): string | null {
    const match = url.match(/\/ocpp\/([^\/]+)/);
    return match ? match[1] : null;
  }
}
