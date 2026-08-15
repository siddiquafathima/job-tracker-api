import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

/**
 * Connection pool (not a single connection) — reuses connections across
 * requests instead of opening/closing one per query, which is the
 * standard pattern for a production Node.js + MySQL backend under load.
 */
export const pool = mysql.createPool(process.env.DATABASE_URL as string);
