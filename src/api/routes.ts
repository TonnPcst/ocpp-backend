import express from "express";
import { pool } from "../config/database";

const router = express.Router();

// Get all charge points
router.get("/charge-points", async (req, res) => {
  try {
    const result = await pool.query(`
            SELECT 
                id, charge_point_id, vendor, model, status,
                last_boot, last_heartbeat, created_at
            FROM charge_points
            ORDER BY last_heartbeat DESC NULLS LAST
        `);
    res.json({ success: true, data: result.rows });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get specific charge point details
router.get("/charge-points/:id", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM charge_points WHERE charge_point_id = $1",
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res
        .status(404)
        .json({ success: false, error: "Charge point not found" });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get all transactions
router.get("/transactions", async (req, res) => {
  try {
    const { status, charge_point_id, limit = 100 } = req.query;

    let query = `
     SELECT 
        t.id, t.charge_point_id, t.connector_id, t.id_tag,
        t.meter_start, t.meter_stop, t.start_time, t.stop_time,
        t.stop_reason, t.consumption,
        cp.vendor, cp.model
      FROM transactions t
      LEFT JOIN charge_points cp ON t.charge_point_id = cp.charge_point_id
      WHERE 1=1 
    `;

    const params: any[] = [];

    if (status === "active") {
      query += " AND t.stop_time is NULL";
    } else if (status === "completed") {
      query += " AND t.stop_time IS NOT NULL";
    }

    if (charge_point_id) {
      params.push(charge_point_id);
      query += ` AND t.charge_point_id = $${params.length}`;
    }

    query += ` ORDER BY t.start_time DESC LIMIT ${parseInt(limit as string)}`;

    const result = await pool.query(query, params);
    res.json({ success: true, data: result.rows });
  } catch (error: any) {
    res.status(500).json({ success: true, error: error.message });
  }
});

// Get transaction details with meter values
router.get("/transactions/:id", async (req, res) => {
  try {
    const transactionResult = await pool.query(
      "SELECT * FROM transactions WHERE id = $1",
      [req.params.id]
    );

    if (transactionResult.rows.length === 0) {
      return res
        .status(404)
        .json({ success: false, error: "Transaction not found" });
    }

    const meterValuesResult = await pool.query(
      `SELECT * FROM meter_values
        WHERE transaction_id = $1
        ORDER BY timestamp ASC`,
      [req.params.id]
    );

    res.json({
      success: true,
      data: {
        transaction: transactionResult.rows[0],
        meterValues: meterValuesResult.rows,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get active transactions
router.get("/transactions/active/list", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        t.*, 
        cp.vendor, cp.model,
        EXTRACT(EPOCH FROM (NOW() - t.start_time)) as duration_seconds
      FROM transactions t
      LEFT JOIN charge_points cp ON t.charge_point_id = cp.charge_point_id
      WHERE t.stop_time IS NULL
      ORDER BY t.start_time DESC
    `);

    res.json({ success: true, data: result.rows });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get statistics
router.get("/stats/overview", async (req, res) => {
  try {
    const stats = await pool.query(`
      SELECT 
        (SELECT COUNT(*) FROM charge_points) as total_charge_points,
        (SELECT COUNT(*) FROM charge_points WHERE last_heartbeat > NOW() - INTERVAL '10 minutes') as online_charge_points,
        (SELECT COUNT(*) FROM transactions WHERE stop_time IS NULL) as active_sessions,
        (SELECT COUNT(*) FROM transactions WHERE stop_time IS NOT NULL) as completed_sessions,
        (SELECT COALESCE(SUM(consumption), 0) FROM transactions WHERE stop_time IS NOT NULL) as total_energy_delivered,
        (SELECT COUNT(DISTINCT id_tag) FROM id_tags WHERE status = 'Accepted') as active_users
    `);

    res.json({ success: true, data: stats.rows[0] });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get connector status history
router.get("/charge-points/:id/status-history", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM connector_status 
       WHERE charge_point_id = $1 
       ORDER BY timestamp DESC 
       LIMIT 100`,
      [req.params.id]
    );

    res.json({ success: true, data: result.rows });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Manage ID Tags
router.get("/id-tags", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM id_tags ORDER BY created_at DESC"
    );
    res.json({ success: true, data: result.rows });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post("/id-tags", async (req, res) => {
  try {
    const { id_tag, status, notes } = req.body;

    const result = await pool.query(
      `INSERT INTO id_tags (id_tag, status, notes) 
       VALUES ($1, $2, $3) 
       RETURNING *`,
      [id_tag, status || "Accepted", notes || null]
    );

    res.json({ success: true, data: result.rows[0] });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.put("/id-tags/:id_tag", async (req, res) => {
  try {
    const { status, notes } = req.body;

    const result = await pool.query(
      `UPDATE id_tags 
       SET status = $1, notes = $2, updated_at = NOW() 
       WHERE id_tag = $3 
       RETURNING *`,
      [status, notes, req.params.id_tag]
    );

    if (result.rows.length === 0) {
      return res
        .status(404)
        .json({ success: false, error: "ID tag not found" });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
