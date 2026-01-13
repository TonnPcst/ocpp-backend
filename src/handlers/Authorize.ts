import { pool } from "../config/database";
import { AuthorizeRequest, AuthorizeResponse } from "../types/ocpp.type";

export class AuthorizeHandler {
  async handle(
    chargePointId: string,
    payload: AuthorizeRequest
  ): Promise<AuthorizeResponse> {
    const result = await pool.query(
      `SELECT status, expiry_date, parent_id_tag 
         FROM id_tags 
         WHERE id_tag = $1`,
      [payload.idTag]
    );

    if (result.rows.length === 0) {
      return {
        idTagInfo: { status: "Invalid" },
      };
    }

    const tag = result.rows[0];

    if (tag.expiry_date && new Date(tag.expiry_date) < new Date()) {
      return {
        idTagInfo: { status: "Expired" },
      };
    }

    if (tag.status === "Blocked") {
      return {
        idTagInfo: { status: "Blocked" },
      };
    }

    return {
      idTagInfo: {
        status: "Accepted",
        expiryDate: tag.expiry_date,
        parentIdTag: tag.parent_id_tag,
      },
    };
  }
}
