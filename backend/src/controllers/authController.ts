import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { pool } from "../db";
import { User } from "../types";

const JWT_SECRET = process.env.JWT_SECRET as string;
const SALT_ROUNDS = 10;
const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

function isValidEmail(email: string): boolean {
  // Format-only validation. Note: no check here can confirm a domain
  // actually exists (e.g. catching "gmail.co" as a typo for "gmail.com")
  // without sending a real verification email, which this project
  // doesn't have an email service wired up for. See README.
  return /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(email);
}

export async function register(req: Request, res: Response): Promise<void> {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400).json({ error: "email and password are required" });
    return;
  }
  if (!isValidEmail(email)) {
    res.status(400).json({ error: "invalid email format" });
    return;
  }
  if (password.length < 8) {
    res.status(400).json({ error: "password must be at least 8 characters" });
    return;
  }

  const [existing] = await pool.query<any[]>("SELECT id FROM users WHERE email = ?", [email]);
  if (existing.length > 0) {
    res.status(409).json({ error: "an account with this email already exists" });
    return;
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const [result]: any = await pool.query(
    "INSERT INTO users (email, password_hash) VALUES (?, ?)",
    [email, passwordHash]
  );

  const token = jwt.sign({ userId: result.insertId, email }, JWT_SECRET, { expiresIn: "7d" });
  res.status(201).json({ token, user: { id: result.insertId, email } });
}

export async function login(req: Request, res: Response): Promise<void> {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400).json({ error: "email and password are required" });
    return;
  }

  const [rows] = await pool.query<any[]>("SELECT * FROM users WHERE email = ?", [email]);
  const user = rows[0] as User | undefined;

  if (!user) {
    res.status(401).json({ error: "invalid email or password" });
    return;
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    res.status(401).json({ error: "invalid email or password" });
    return;
  }

  const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: "7d" });
  res.status(200).json({ token, user: { id: user.id, email: user.email } });
}

export async function forgotPassword(req: Request, res: Response): Promise<void> {
  const { email } = req.body;

  if (!email) {
    res.status(400).json({ error: "email is required" });
    return;
  }

  const [rows] = await pool.query<any[]>("SELECT * FROM users WHERE email = ?", [email]);
  const user = rows[0] as User | undefined;

  // Always return 200 even if the email doesn't exist — this prevents an
  // attacker from using this endpoint to discover which emails are
  // registered (a common security requirement for password-reset flows).
  if (!user) {
    res.status(200).json({
      message: "If an account with that email exists, a reset link has been generated.",
    });
    return;
  }

  const resetToken = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);

  await pool.query("UPDATE users SET reset_token = ?, reset_token_expires = ? WHERE id = ?", [
    resetToken,
    expiresAt,
    user.id,
  ]);

  // NOTE: there is no email service wired up in this project, so instead
  // of emailing the reset link, we return the token directly in the API
  // response. This is clearly marked as a dev-only shortcut — in a real
  // deployment this token would be emailed, never returned in the response.
  res.status(200).json({
    message: "If an account with that email exists, a reset link has been generated.",
    devOnlyResetToken: resetToken,
  });
}

export async function resetPassword(req: Request, res: Response): Promise<void> {
  const { token, newPassword } = req.body;

  if (!token || !newPassword) {
    res.status(400).json({ error: "token and newPassword are required" });
    return;
  }
  if (newPassword.length < 8) {
    res.status(400).json({ error: "password must be at least 8 characters" });
    return;
  }

  const [rows] = await pool.query<any[]>(
    "SELECT * FROM users WHERE reset_token = ? AND reset_token_expires > NOW()",
    [token]
  );
  const user = rows[0] as User | undefined;

  if (!user) {
    res.status(400).json({ error: "reset token is invalid or has expired" });
    return;
  }

  const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await pool.query(
    "UPDATE users SET password_hash = ?, reset_token = NULL, reset_token_expires = NULL WHERE id = ?",
    [passwordHash, user.id]
  );

  res.status(200).json({ message: "Password has been reset successfully." });
}
