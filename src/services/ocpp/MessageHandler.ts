import { AuthorizeHandler } from "../../handlers/Authorize";
import { BootNotificationHandler } from "../../handlers/BootNotification";
import { HeartbeatHandler } from "../../handlers/Heartbeat";
import { MeterValuesHandler } from "../../handlers/MeterValues";
import { StartTransactionHandler } from "../../handlers/StartTransaction";
import { StatusNotificationHandler } from "../../handlers/StatusNotification";
import { StopTransactionHandler } from "../../handlers/StopTransaction";
import {
  OCPPCall,
  OCPPCallError,
  OCPPCallResult,
  OCPPMessage,
  OCPPMessageType,
} from "../../types/ocpp.type";
import { logger } from "../../utils/logger";

export class MessageHandler {
  private handlers: Map<string, any> = new Map();

  constructor() {
    this.handlers.set("BootNotification", new BootNotificationHandler());
    this.handlers.set("Heartbeat", new HeartbeatHandler());
    this.handlers.set("StatusNotification", new StatusNotificationHandler());
    this.handlers.set("StartTransaction", new StartTransactionHandler());
    this.handlers.set("StopTransaction", new StopTransactionHandler());
    this.handlers.set("Authorize", new AuthorizeHandler());
    this.handlers.set("MeterValues", new MeterValuesHandler());
  }

  async handleMessage(
    chargePointId: string,
    message: OCPPMessage
  ): Promise<OCPPMessage | null> {
    if (!Array.isArray(message) || message.length < 2) {
      return this.createError(
        "",
        "FormatViolation",
        "Invalid message format",
        {}
      );
    }

    const messageType = message[0];

    if (messageType === OCPPMessageType.CALL) {
      return await this.handleCall(chargePointId, message as OCPPCall);
    } else if (messageType === OCPPMessageType.CALLRESULT) {
      logger.info(`Received CallResult for message ${message[1]}:`, message[2]);
      return null;
    }

    return this.createError(
      "",
      "NotSupported",
      "Message type not supported",
      {}
    );
  }

  private async handleCall(
    chargePointId: string,
    call: OCPPCall
  ): Promise<OCPPMessage> {
    const [, messageId, action, payload] = call;

    const handler = this.handlers.get(action);
    if (!handler) {
      return this.createError(
        messageId,
        "NotImplemented",
        `Action ${action} not implemented`,
        {}
      );
    }

    try {
      const result = await handler.handle(chargePointId, payload);
      return this.createCallResult(messageId, result);
    } catch (error: any) {
      logger.error(`Error handing ${action}:`, error);
      return this.createError(messageId, "InternalError", error.message, {});
    }
  }

  private createCallResult(messageId: string, payload: any): OCPPCallResult {
    return [OCPPMessageType.CALLRESULT, messageId, payload];
  }

  private createError(
    messageId: string,
    errorCode: string,
    errorDescription: string,
    errorDetails: any
  ): OCPPCallError {
    return [
      OCPPMessageType.CALLERROR,
      messageId,
      errorCode,
      errorDescription,
      errorDetails,
    ];
  }
}
