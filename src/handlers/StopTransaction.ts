import { pool } from "../config/database";
import {
  StopTransactionRequest,
  StopTransactionResponse,
} from "../types/ocpp.type";

export class StopTransactionHandler {
  async handle(
    chargePointId: string,
    payload: StopTransactionRequest
  ): Promise<StopTransactionResponse> {
    await pool.query(
      `UPDATE transactions
       SET meter_stop = $1, stop_time = $2, stop_reason = $3
       WHERE id = $4`,
      [
        payload.meterStop,
        payload.timestamp,
        payload.reason,
        payload.transactionId,
      ]
    );

    return {
      idTagInfo: { status: "Accepted" },
    };
  }
}
