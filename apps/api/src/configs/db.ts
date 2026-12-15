import { Pool } from "pg";

export const pool = new Pool({ connectionString: process.env.POSTGRES_URL });

export async function connectDb() {
  await pool.query("select 1");
}
