import { Request, Response } from "express";
import { pool } from "../db";

const VALID_STATUSES = ["APPLIED", "INTERVIEW", "OFFER", "REJECTED"];

export async function createApplication(req: Request, res: Response): Promise<void> {
  const userId = req.user!.userId;
  const { company, role, status, appliedDate, notes } = req.body;

  if (!company || !role || !appliedDate) {
    res.status(400).json({ error: "company, role, and appliedDate are required" });
    return;
  }
  if (status && !VALID_STATUSES.includes(status)) {
    res.status(400).json({ error: `status must be one of: ${VALID_STATUSES.join(", ")}` });
    return;
  }

  const [result]: any = await pool.query(
    `INSERT INTO job_applications (user_id, company, role, status, applied_date, notes)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [userId, company, role, status || "APPLIED", appliedDate, notes || null]
  );

  res.status(201).json({ id: result.insertId, company, role, status: status || "APPLIED", appliedDate, notes: notes || null });
}

export async function listApplications(req: Request, res: Response): Promise<void> {
  const userId = req.user!.userId;
  const { status } = req.query;

  let query = "SELECT * FROM job_applications WHERE user_id = ?";
  const params: any[] = [userId];

  if (status) {
    if (!VALID_STATUSES.includes(status as string)) {
      res.status(400).json({ error: `status must be one of: ${VALID_STATUSES.join(", ")}` });
      return;
    }
    query += " AND status = ?";
    params.push(status);
  }

  query += " ORDER BY applied_date DESC";

  const [rows] = await pool.query(query, params);
  res.status(200).json(rows);
}

export async function getApplication(req: Request, res: Response): Promise<void> {
  const userId = req.user!.userId;
  const { id } = req.params;

  const [rows]: any = await pool.query(
    "SELECT * FROM job_applications WHERE id = ? AND user_id = ?",
    [id, userId]
  );

  if (rows.length === 0) {
    res.status(404).json({ error: "application not found" });
    return;
  }

  res.status(200).json(rows[0]);
}

export async function updateApplication(req: Request, res: Response): Promise<void> {
  const userId = req.user!.userId;
  const { id } = req.params;
  const { company, role, status, appliedDate, notes } = req.body;

  if (status && !VALID_STATUSES.includes(status)) {
    res.status(400).json({ error: `status must be one of: ${VALID_STATUSES.join(", ")}` });
    return;
  }

  const [existing]: any = await pool.query(
    "SELECT id FROM job_applications WHERE id = ? AND user_id = ?",
    [id, userId]
  );
  if (existing.length === 0) {
    res.status(404).json({ error: "application not found" });
    return;
  }

  await pool.query(
    `UPDATE job_applications
     SET company = COALESCE(?, company),
         role = COALESCE(?, role),
         status = COALESCE(?, status),
         applied_date = COALESCE(?, applied_date),
         notes = COALESCE(?, notes)
     WHERE id = ? AND user_id = ?`,
    [company, role, status, appliedDate, notes, id, userId]
  );

  const [rows]: any = await pool.query("SELECT * FROM job_applications WHERE id = ?", [id]);
  res.status(200).json(rows[0]);
}

export async function deleteApplication(req: Request, res: Response): Promise<void> {
  const userId = req.user!.userId;
  const { id } = req.params;

  const [result]: any = await pool.query(
    "DELETE FROM job_applications WHERE id = ? AND user_id = ?",
    [id, userId]
  );

  if (result.affectedRows === 0) {
    res.status(404).json({ error: "application not found" });
    return;
  }

  res.status(204).send();
}

export async function getStats(req: Request, res: Response): Promise<void> {
  const userId = req.user!.userId;

  const [rows]: any = await pool.query(
    `SELECT status, COUNT(*) as count
     FROM job_applications
     WHERE user_id = ?
     GROUP BY status`,
    [userId]
  );

  const stats: Record<string, number> = { APPLIED: 0, INTERVIEW: 0, OFFER: 0, REJECTED: 0 };
  for (const row of rows) {
    stats[row.status] = row.count;
  }
  const total = Object.values(stats).reduce((a, b) => a + b, 0);

  res.status(200).json({ total, byStatus: stats });
}
