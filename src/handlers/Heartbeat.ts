import { pool } from "../config/database";
import { HeartbeatRequest, HeartbeatResponse } from "../types/ocpp.type";

export class HeartbeatHandler {
  async handle(
    chargePointId: string,
    payload: HeartbeatRequest
  ): Promise<HeartbeatResponse> {
    await pool.query(
      "UPDATE charge_points SET last_heartbeat = NOW() WHERE charge_point_id = $1",
      [chargePointId]
    );

    return {
      currentTime: new Date().toISOString(),
    };
  }
}
