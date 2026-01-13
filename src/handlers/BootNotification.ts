import { pool } from "../config/database";
import {
  BootNotificationRequest,
  BootNotificationResponse,
} from "../types/ocpp.type";

export class BootNotificationHandler {
  async handle(
    chargePointId: string,
    payload: BootNotificationRequest
  ): Promise<BootNotificationResponse> {
    await pool.query(
      `INSERT INTO charge_points (charge_point_id, vendor, model, serial_number, firmware_version, last_boot)
       VALUES ($1, $2, $3, $4, $5, NOW())
       ON CONFLICT (charge_point_id) 
       DO UPDATE SET vendor = $2, model = $3, serial_number = $4, firmware_version = $5, last_boot = NOW()`,
      [
        chargePointId,
        payload.chargePointVendor,
        payload.chargePointModel,
        payload.chargePointSerialNumber,
        payload.firewareVersion,
      ]
    );

    return {
      status: "Accepted",
      currentTime: new Date().toISOString(),
      interval: 300,
    };
  }
}
