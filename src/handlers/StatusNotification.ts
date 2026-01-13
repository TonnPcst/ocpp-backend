import { pool } from "../config/database";
import {
  StatusNotificationRequest,
  StatusNotificationResponse,
} from "../types/ocpp.type";

export class StatusNotificationHandler {
  async handle(
    chargePointId: string,
    payload: StatusNotificationRequest
  ): Promise<StatusNotificationResponse> {
    await pool.query(
      `INSERT INTO connector_status (charge_point_id, connector_id, status, error_code, timestamp)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        chargePointId,
        payload.connectorId,
        payload.status,
        payload.errorCode,
        payload.timestamp || new Date().toISOString(),
      ]
    );

    return {};
  }
}
