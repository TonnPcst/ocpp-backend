import { pool } from "../config/database";
import { MeterValuesRequest, MeterValuesResponse } from "../types/ocpp.type";

export class MeterValuesHandler {
  async handle(
    chargePointId: string,
    payload: MeterValuesRequest
  ): Promise<MeterValuesResponse> {
    for (const meterValue of payload.meterValue) {
      for (const sample of meterValue.sampledValue) {
        await pool.query(
          `INSERT INTO meter_values 
           (transaction_id, charge_point_id, connector_id, timestamp, measurand, phase, unit, value, context, format, location)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
          [
            payload.transactionId || null,
            chargePointId,
            payload.connectorId,
            meterValue.timestamp,
            sample.measurand || "Energy.Active.Import.Register",
            sample.phase || null,
            sample.unit || "Wh",
            parseFloat(sample.value),
            sample.context || "Sample.Periodic",
            sample.format || "Raw",
            sample.location || "Outlet",
          ]
        );
      }
    }

    return {};
  }
}
