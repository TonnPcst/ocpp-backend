import { pool } from "../config/database";
import {
  StartTransactionRequest,
  StartTransactionResponse,
} from "../types/ocpp.type";

export class StartTransactionHandler {
  async handle(
    chargePointId: string,
    payload: StartTransactionRequest
  ): Promise<StartTransactionResponse> {
    const authResult = await pool.query(
      "SELECT status FROM id_tags WHERE id_tag = $1",
      [payload.idTag]
    );

    if (
      authResult.rows.length === 0 ||
      authResult.rows[0].status !== "Accepted"
    ) {
      return {
        transactionId: 0,
        idtagInfo: { status: "Invalid" },
      };
    }

    const result = await pool.query(
      `INSERT INTO transactions (charge_point_id, connector_id, id_tag, meter_start, start_time)
       VALUES (1$, $2, $3, $4, $5)
       RETURNING id`,
      [
        chargePointId,
        payload.connectorId,
        payload.idTag,
        payload.meterStart,
        payload.timestamp,
      ]
    );

    return {
      transactionId: result.rows[0].id,
      idtagInfo: { status: "Accepted" },
    };
  }
}
